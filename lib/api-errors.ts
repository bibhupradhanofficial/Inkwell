import { NextResponse } from "next/server";
import type { ApiErrorCode, ApiErrorResponse } from "@/lib/types";

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status }
  );
}
