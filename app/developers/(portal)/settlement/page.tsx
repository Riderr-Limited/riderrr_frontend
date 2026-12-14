import { redirect } from "next/navigation";

/** Split payments were replaced by prepaid and postpaid billing: old links land on Billing. */
export default function SettlementPage() {
  redirect("/developers/billing");
}
