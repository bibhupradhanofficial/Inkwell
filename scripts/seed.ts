import { createClient } from "@supabase/supabase-js";

type DemoUser = {
  email: string;
  displayName: string;
};

const DEMO_USERS: DemoUser[] = [
  { email: "alice@inkwell.test", displayName: "Alice" },
  { email: "bob@inkwell.test", displayName: "Bob" },
  { email: "carol@inkwell.test", displayName: "Carol" },
];

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function seed() {
  const supabaseUrl = getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const secretKey = getRequiredEnv("SUPABASE_SECRET_KEY");
  const demoPassword = getRequiredEnv("NEXT_PUBLIC_DEMO_PASSWORD");

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: listData, error: listError } =
    await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });

  if (listError) {
    throw new Error(`Failed to list existing users: ${listError.message}`);
  }

  const existingByEmail = new Map(
    listData.users
      .filter((u) => typeof u.email === "string")
      .map((u) => [u.email!.toLowerCase(), u])
  );

  for (const demoUser of DEMO_USERS) {
    const email = demoUser.email.toLowerCase();
    const existing = existingByEmail.get(email);
    let userId: string;

    if (existing) {
      const { data: updated, error: updateError } =
        await supabase.auth.admin.updateUserById(existing.id, {
          password: demoPassword,
          email_confirm: true,
          user_metadata: { display_name: demoUser.displayName },
        });

      if (updateError || !updated.user) {
        throw new Error(
          `Failed to update user ${email}: ${updateError?.message ?? "unknown error"}`
        );
      }
      userId = updated.user.id;
      console.log(`Verified existing demo user: ${email}`);
    } else {
      const { data: created, error: createError } =
        await supabase.auth.admin.createUser({
          email,
          password: demoPassword,
          email_confirm: true,
          user_metadata: { display_name: demoUser.displayName },
        });

      if (createError || !created.user) {
        throw new Error(
          `Failed to create user ${email}: ${createError?.message ?? "unknown error"}`
        );
      }
      userId = created.user.id;
      console.log(`Created demo user: ${email}`);
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        email,
        display_name: demoUser.displayName,
      },
      { onConflict: "id" }
    );

    if (profileError) {
      if (
        profileError.code === "PGRST205" ||
        profileError.message.includes("public.profiles")
      ) {
        throw new Error(
          "Database tables are missing. Run supabase/migrations/0001_init.sql in the Supabase SQL Editor first, then re-run npm run seed."
        );
      }
      throw new Error(
        `Failed to sync profile for ${email}: ${profileError.message}`
      );
    }
  }

  console.log("Seed complete: alice, bob, carol ready.");
}

seed().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed failed: ${message}`);
  process.exit(1);
});
