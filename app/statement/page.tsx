import { PortalPage, portalMetadata } from "@/app/components/PortalPage";
import { money } from "@/lib/billing";
import { getBillingSynced } from "@/lib/stripe-sync";
import { PayForm } from "./PayForm";

const NOTES: Record<string, string> = {
  paid: "Thank you. Your payment went through and will show on your statement in a moment. Refresh this page if the balance hasn't changed yet.",
  canceled: "Your payment was canceled and you were not charged.",
};

export const metadata = portalMetadata("Statement");

export default function StatementPage({ searchParams }: PageProps<"/statement">) {
  return (
    <PortalPage title="Statement" active="/statement">
      {async (tenant) => {
        const params = await searchParams;
        const note = NOTES[params.paid === "1" ? "paid" : params.canceled === "1" ? "canceled" : ""];
        const billing = await getBillingSynced(tenant.id);
        return (
          <section className="pcard pcard-wide">
            <h2 className="pcard-head">Statement</h2>
            <div className="pcard-body">
              {note && <p className="form-note ok" role="status">{note}</p>}
              <p>
                To pay your balance, click &quot;Proceed to Payment&quot;. The amount is filled in for you: it is the
                full amount due below, after any credit.
              </p>
              <div className="ptable-wrap">
                <table className="ptable">
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Item</th>
                      <th scope="col">Description</th>
                      <th scope="col" className="num">Amount</th>
                      <th scope="col" className="num">Tax</th>
                      <th scope="col" className="num">Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billing.charges.map((charge) => (
                      <tr key={charge.id}>
                        <td>{charge.date}</td>
                        <td>{charge.item}</td>
                        <td>{charge.description}</td>
                        <td className="num">{money(charge.amountCents)}</td>
                        <td className="num">{money(charge.taxCents)}</td>
                        <td className="num">{money(charge.dueCents)}</td>
                      </tr>
                    ))}
                    {billing.charges.length === 0 && (
                      <tr>
                        <td colSpan={6} className="ptable-empty">Nothing is due right now.</td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr><th scope="row" colSpan={5}>Subtotal:</th><td className="num"><strong>{money(billing.outstandingCents)}</strong></td></tr>
                    <tr><td colSpan={5} className="num">Credit:</td><td className="num">{money(billing.creditCents)}</td></tr>
                    <tr><th scope="row" colSpan={5}>Amount Due:</th><td className="num"><strong>{money(billing.amountDueCents)}</strong></td></tr>
                  </tfoot>
                </table>
              </div>
              <p>
                Your payment is applied to the oldest charges first. If you have credit on your account, it is applied
                first.
              </p>
            </div>
            <PayForm amountDue={(billing.amountDueCents / 100).toFixed(2)} />
          </section>
        );
      }}
    </PortalPage>
  );
}
