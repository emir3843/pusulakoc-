import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const [products, paymentMethods] = await Promise.all([
    db.product.findMany({ where: { isActive: true }, orderBy: { price: "asc" } }),
    db.paymentMethod.findMany({ where: { isActive: true } }),
  ]);

  return NextResponse.json({ products, paymentMethods });
}
