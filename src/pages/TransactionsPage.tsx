import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, CircleDollarSign, Receipt } from 'lucide-react'
import { formatRupees } from '../data/products'
import { useBookingStore } from '../store/bookings'
import { useStudentSession } from '../store/studentSession'
import { bookingStatusLabels } from '../utils/booking'

export default function TransactionsPage() {
  const student = useStudentSession((state) => state.student)
  const transactions = useBookingStore((state) => state.transactions)
  const bookings = useBookingStore((state) => state.bookings)
  const email = student?.email.toLowerCase() ?? ''
  const visibleTransactions = transactions
    .filter((transaction) => transaction.studentEmail.toLowerCase() === email || transaction.lenderEmail.toLowerCase() === email)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))

  return (
    <main className="rental-flow-page">
      <div className="rental-flow-container">
        <Link className="rental-back-link" to="/dashboard"><ArrowLeft size={16} /> Back to dashboard</Link>
        <header className="rental-flow-heading">
          <div><span className="rental-flow-eyebrow"><Receipt size={14} /> UPES Dehradun · Local records</span><h1>Transactions</h1><p>Payment, refund, and lender settlement entries for your demonstration rentals.</p></div>
          <span className="demo-checkout-pill">Simulated only</span>
        </header>
        <section className="rental-flow-card">
          <div className="rental-card-heading"><div><span><CircleDollarSign size={15} /></span><div><h2>Transaction history</h2><p>Refundable deposits remain separate from CampusLoop commission revenue.</p></div></div><span className="sample-pill">{visibleTransactions.length} records</span></div>
          {visibleTransactions.length ? (
            <div className="rental-transaction-list">
              {visibleTransactions.map((transaction) => {
                const booking = bookings.find((item) => item.id === transaction.bookingId)
                const label = transaction.type === 'payment'
                  ? 'Simulated payment'
                  : transaction.type === 'refund'
                    ? `Simulated ${transaction.refundType ?? ''} refund`
                    : 'Simulated lender settlement'
                return (
                  <article key={transaction.id}>
                    <div className="rental-transaction-main">
                      <strong>{label} · {transaction.productName}</strong>
                      <small>{transaction.id} · {new Date(transaction.createdAt).toLocaleString('en-IN')}</small>
                      <small>{booking ? bookingStatusLabels[booking.status] : 'Booking record unavailable'} · {transaction.status.replace(/_/g, ' ')}</small>
                    </div>
                    <div className="rental-transaction-amount"><strong>{formatRupees(transaction.amount)}</strong><small>{transaction.type === 'settlement' ? `Lender payout · ${formatRupees(transaction.rentalCharge)} rental less ${formatRupees(transaction.commissionAmount)} commission` : transaction.type === 'refund' ? `Deposit returned: ${formatRupees(transaction.depositRefunded)}` : `Rental ${formatRupees(transaction.rentalCharge)} + refundable deposit ${formatRupees(transaction.deposit)}`}</small></div>
                    <Link className="button button-light" to={`/rental/${transaction.bookingId}`} aria-label={`View ${transaction.productName} rental`}><ArrowUpRight size={15} /> Rental</Link>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="rental-flow-empty"><Receipt size={26} /><h2>No transactions yet</h2><p>Simulated payment and rental lifecycle transactions will appear here.</p><Link className="button button-dark" to="/explore">Explore rentals</Link></div>
          )}
          <p className="rental-form-hint">These are local demonstration records, not bank transactions, real refunds, or real escrow settlements.</p>
        </section>
      </div>
    </main>
  )
}
