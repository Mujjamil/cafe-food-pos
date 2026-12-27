# Tave café register

Run `npm ci` and `npm run dev` for the sample register. Build with `npm run build`. Demo data stays in this browser. Clear the example order with the trash icon. Try TAVE10 for a 10% discount.

Prices are stored in paise. Edit sample rupee prices in Manage Items. Large adds ₹30. Older USD data stays separate from INR reports.

## Supabase

Use a dedicated project with public signups disabled. Run supabase.sql and then table-orders.sql once each in the SQL editor and create confirmed staff accounts in Authentication. Copy .env.example to .env.local and supply the project URL and publishable key. Never use a service role key. Restart Vite or rebuild. Both fields are required for staff login and order storage. Test with a staff account before use. Each cashier sees only their own completed orders. The remaining settings, drafts, reservation and supplier notes stay on the device per account. Use trusted devices.

## Before live use

Replace the sample branding, INR menu, tax rate, voucher and generated product imagery with approved café details. Totals are calculated in the browser. Add server-side pricing validation and reconciliation before relying on these records for accounting. Checkout records externally collected payments. No card or QR processing is included. Reports, cash flow, notifications and activity share a basic paid-order summary.

## Dine-in

Choose Dine-in and select a table or enter a number from 1 to 999. Add items and press Place Order to keep the bill open. Reopen the ticket via Table & Floor to update it or check out. Payment or confirmed cancellation releases the table. Switching tables keeps unfinished changes as local drafts. Use the trash button on an edited saved order to restore a saved order.

Demo orders stay in this browser. With Supabase, run table-orders.sql once on existing installations. Saved tables are scoped to each cashier like paid receipts. Other cashiers have separate table lists. Unsaved changes stay on this device.

## Kitchen order tickets (KOT)

For dine-in, use KOT & Hold to save the order and open a kitchen slip. Print KOT uses the browser print dialog. Select the kitchen printer there. Closing the preview or cancelling printing leaves the bill on hold. View KOT lets you pick an earlier round for reprinting. Adding a round sends only new items to the next slip. Sent items and their prices are locked.

Use Checkout to record money collected externally. Enter a smaller amount to keep the balance open or leave the field blank to record the full balance. A partial payment stays on the table until settlement. Paid-order reports include the bill once it is settled. Held orders cannot be cancelled through the register. No additional SQL is needed beyond the two setup scripts. Kitchen tickets and partial payments use the existing table order JSON.

## Overview and settlement

Open Overview or Table & Floor for the seating plan. Table Number shows tables 1–8 by default. Use Add Table to save extra numbers (9–999) for this cashier in this browser. Open table alone does not add a permanent tile. Additional active and recently paid tables appear in the same grid. Select a status to filter. New Order shows available tables. Hold orders includes printed KOT tables that still have an unpaid balance.

Use the printer icon to preview a guest bill. Mark it printed after printing. This status is local to this register. The eye opens the selected table in Orders. Use View KOT there to review kitchen tickets. A paid table shows the receipt shortcut for five minutes and is immediately reusable. Select a running or held table to see its bill. Review and save pending edits before settling. Choose Settle Bill, select the payment method, then confirm the amount collected. Full settlement releases the table and opens Order History. Select a paid order to view or reprint its receipt.
# cafe-food-pos
