import { NextRequest, NextResponse } from "next/server";
import { getComparisonMatrixByIds } from "@/modules/catalog/compare.service";

export async function GET(req: NextRequest) {
  const idsParam = req.nextUrl.searchParams.get("ids") ?? "";
  const ids = idsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const matrix = await getComparisonMatrixByIds(ids);
  return NextResponse.json(matrix);
}
