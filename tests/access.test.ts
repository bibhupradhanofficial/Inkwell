import fs from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

function loadLocalEnv(): void {
  const root = process.cwd();
  const envPath = path.join(root, ".env");
  const envLocalPath = path.join(root, ".env.local");

  if (fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
  if (fs.existsSync(envLocalPath)) {
    process.loadEnvFile(envLocalPath);
  }
}

loadLocalEnv();

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

type SignedInActor = {
  client: SupabaseClient;
  userId: string;
  email: string;
};

async function signInActor(
  url: string,
  publishableKey: string,
  email: string,
  password: string
): Promise<SignedInActor> {
  const client = createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    throw new Error(
      `Failed to sign in ${email}: ${error?.message ?? "unknown error"}`
    );
  }

  return {
    client,
    userId: data.user.id,
    email,
  };
}

describe("RLS document access control", () => {
  let alice: SignedInActor;
  let bob: SignedInActor;
  let carol: SignedInActor;
  let createdDocId: string | null = null;
  let viewerDocId: string | null = null;

  beforeAll(async () => {
    const supabaseUrl = getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
    const publishableKey = getRequiredEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
    const demoPassword = getRequiredEnv("NEXT_PUBLIC_DEMO_PASSWORD");

    [alice, bob, carol] = await Promise.all([
      signInActor(supabaseUrl, publishableKey, "alice@inkwell.test", demoPassword),
      signInActor(supabaseUrl, publishableKey, "bob@inkwell.test", demoPassword),
      signInActor(supabaseUrl, publishableKey, "carol@inkwell.test", demoPassword),
    ]);
  });

  afterAll(async () => {
    if (createdDocId && alice) {
      await alice.client.from("documents").delete().eq("id", createdDocId);
    }
    if (viewerDocId && alice) {
      await alice.client.from("documents").delete().eq("id", viewerDocId);
    }
  });

  it("enforces owner, shared editor, and unauthorized user rules via RLS", async () => {
    const initialTitle = "RLS Access Test Document";
    const { data: created, error: createError } = await alice.client
      .from("documents")
      .insert({
        owner_id: alice.userId,
        title: initialTitle,
        content: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Alice private text" }] }],
        },
      })
      .select("id, title, version")
      .single();

    expect(createError).toBeNull();
    expect(created).not.toBeNull();
    createdDocId = created!.id;

    // 1. Before sharing: Bob cannot read or update Alice's document.
    const bobReadBefore = await bob.client
      .from("documents")
      .select("id, title")
      .eq("id", createdDocId)
      .maybeSingle();
    expect(bobReadBefore.error).toBeNull();
    expect(bobReadBefore.data).toBeNull();

    const bobUpdateBefore = await bob.client
      .from("documents")
      .update({ title: "Bob Unauthorized Edit" })
      .eq("id", createdDocId)
      .select("id, title");
    expect(bobUpdateBefore.data ?? []).toHaveLength(0);

    const aliceVerifyUnchanged = await alice.client
      .from("documents")
      .select("title, version")
      .eq("id", createdDocId)
      .single();
    expect(aliceVerifyUnchanged.data?.title).toBe(initialTitle);
    expect(aliceVerifyUnchanged.data?.version).toBe(1);

    // 2. Alice shares the document with Bob as an editor.
    const { error: shareError } = await alice.client
      .from("document_shares")
      .insert({
        document_id: createdDocId,
        user_id: bob.userId,
        role: "editor",
      });
    expect(shareError).toBeNull();

    // 3. After sharing: Bob can read and update, but cannot delete or re-share.
    const bobReadAfter = await bob.client
      .from("documents")
      .select("id, title")
      .eq("id", createdDocId)
      .single();
    expect(bobReadAfter.error).toBeNull();
    expect(bobReadAfter.data?.title).toBe(initialTitle);

    const updatedTitle = "Bob Shared Edit";
    const bobUpdateAfter = await bob.client
      .from("documents")
      .update({ title: updatedTitle })
      .eq("id", createdDocId)
      .select("id, title, version")
      .single();
    expect(bobUpdateAfter.error).toBeNull();
    expect(bobUpdateAfter.data?.title).toBe(updatedTitle);
    expect(bobUpdateAfter.data?.version).toBe(2);

    const aliceSeesBobEdit = await alice.client
      .from("documents")
      .select("title, version")
      .eq("id", createdDocId)
      .single();
    expect(aliceSeesBobEdit.data?.title).toBe(updatedTitle);
    expect(aliceSeesBobEdit.data?.version).toBe(2);

    const bobDeleteAttempt = await bob.client
      .from("documents")
      .delete()
      .eq("id", createdDocId)
      .select("id");
    expect(bobDeleteAttempt.data ?? []).toHaveLength(0);

    const aliceConfirmsStillExists = await alice.client
      .from("documents")
      .select("id, title")
      .eq("id", createdDocId)
      .single();
    expect(aliceConfirmsStillExists.data?.title).toBe(updatedTitle);

    const bobReshareAttempt = await bob.client.from("document_shares").insert({
      document_id: createdDocId,
      user_id: carol.userId,
      role: "editor",
    });
    expect(bobReshareAttempt.error).not.toBeNull();

    // 4. Carol still sees nothing and cannot modify the document.
    const carolRead = await carol.client
      .from("documents")
      .select("id, title")
      .eq("id", createdDocId)
      .maybeSingle();
    expect(carolRead.error).toBeNull();
    expect(carolRead.data).toBeNull();

    const carolUpdate = await carol.client
      .from("documents")
      .update({ title: "Carol Unauthorized Edit" })
      .eq("id", createdDocId)
      .select("id, title");
    expect(carolUpdate.data ?? []).toHaveLength(0);

    const aliceConfirmsCarolBlocked = await alice.client
      .from("documents")
      .select("title, version")
      .eq("id", createdDocId)
      .single();
    expect(aliceConfirmsCarolBlocked.data?.title).toBe(updatedTitle);
    expect(aliceConfirmsCarolBlocked.data?.version).toBe(2);

    // 5. Alice cleans up her document.
    const aliceDelete = await alice.client
      .from("documents")
      .delete()
      .eq("id", createdDocId)
      .select("id");
    expect(aliceDelete.error).toBeNull();
    expect(aliceDelete.data).toHaveLength(1);
    createdDocId = null;
  });

  it("allows a viewer to read but blocks updates, delete, and re-sharing via RLS", async () => {
    const initialTitle = "Viewer RLS Test Document";
    const { data: created, error: createError } = await alice.client
      .from("documents")
      .insert({
        owner_id: alice.userId,
        title: initialTitle,
        content: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Read only content" }] }],
        },
      })
      .select("id, title, version")
      .single();

    expect(createError).toBeNull();
    expect(created).not.toBeNull();
    viewerDocId = created!.id;

    // 1. Alice shares the document with Bob as a viewer.
    const { error: shareError } = await alice.client
      .from("document_shares")
      .insert({
        document_id: viewerDocId,
        user_id: bob.userId,
        role: "viewer",
      });
    expect(shareError).toBeNull();

    // 2. Bob (viewer) can read the document.
    const bobRead = await bob.client
      .from("documents")
      .select("id, title, version")
      .eq("id", viewerDocId)
      .single();
    expect(bobRead.error).toBeNull();
    expect(bobRead.data?.title).toBe(initialTitle);

    // 3. Bob (viewer) cannot update the document; re-reading confirms data is unchanged.
    const bobUpdate = await bob.client
      .from("documents")
      .update({ title: "Viewer Unauthorized Edit" })
      .eq("id", viewerDocId)
      .select("id, title");
    expect(bobUpdate.data ?? []).toHaveLength(0);

    const aliceReRead = await alice.client
      .from("documents")
      .select("title, version")
      .eq("id", viewerDocId)
      .single();
    expect(aliceReRead.error).toBeNull();
    expect(aliceReRead.data?.title).toBe(initialTitle);
    expect(aliceReRead.data?.version).toBe(1);

    // 4. Bob (viewer) cannot delete or re-share; Carol still sees nothing.
    const bobDelete = await bob.client
      .from("documents")
      .delete()
      .eq("id", viewerDocId)
      .select("id");
    expect(bobDelete.data ?? []).toHaveLength(0);

    const bobReshare = await bob.client.from("document_shares").insert({
      document_id: viewerDocId,
      user_id: carol.userId,
      role: "viewer",
    });
    expect(bobReshare.error).not.toBeNull();

    const carolRead = await carol.client
      .from("documents")
      .select("id")
      .eq("id", viewerDocId)
      .maybeSingle();
    expect(carolRead.error).toBeNull();
    expect(carolRead.data).toBeNull();

    // 5. Alice cleans up her document.
    const aliceDelete = await alice.client
      .from("documents")
      .delete()
      .eq("id", viewerDocId)
      .select("id");
    expect(aliceDelete.error).toBeNull();
    expect(aliceDelete.data).toHaveLength(1);
    viewerDocId = null;
  });
});
