import { NextResponse } from "next/server";
import { PRODUCTS } from "@/lib/data";

export function GET() {
  return NextResponse.json(PRODUCTS);
}
