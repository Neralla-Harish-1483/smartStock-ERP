# Phase 6 finance and wholesale review

## Impact and implementation status

Implemented locally for pharmacy stores. The retail storefront has no new finance routes in its navigation. Pharmacy owners and platform administrators with store access can approve expenses, register trade customers and bill wholesale orders. A branch employee with Finance access can see reports and accounts, submit expenses, create categories and record supplier payments. Existing employee permission lists remain unchanged. Newly assigned Accountant presets include Finance.

## Files and migration

- DataBase-Tables/migrations/pharmacy_phase_6.sql requires the Phase 5 trigger function. It adds t_pharmacy_journal with unique branch references and a statement trigger preventing changes or deletions. Applied locally.
- backend-fastapi/app includes pharmacy_finance.py in databasemodels, models, services and routes. main.py registers the API. workforce_access.py defines grants. pharmacy_sales.py applies server-selected contract prices during settlement.
- frontend/src includes app/app.routes.ts, services/storefront/storefront.service.ts and components/pharmacy finance.ts, finance.html, finance.css, nav.ts and workforce.ts.
- backend-fastapi/tests/test_finance.py covers the new workflows.

## API and screens

Authenticated GET /stores/{store_code}/pharmacy/finance?month=YYYY-MM returns a branch snapshot. The selected month applies to expenses and profit. Customer and supplier ledgers cover the full history. POST under the same path to categories, expenses, expenses/{id}, accounts, payments or trade. GET receipt/{id} returns a private download.

1. Expenses supports custom categories, manual payment methods, JPEG or PNG receipts up to 2 MB, and 1 to 36 monthly occurrences. The initial receipt belongs to the first occurrence. Each occurrence has its own decision. Future expenses cannot be approved. Gross payroll posts automatically from approved payslips.
2. Supplier accounts totals received units at batch cost less purchase returns and recorded payments. Use Batches and expiry to return stock. Opening debt and payments made outside the system require reconciliation before relying on balances.
3. Profit and loss compares two calendar months and exports CSV. This operational report subtracts refunds, net included sales tax, cost of dispensed stock, damage, approved expenses and approved gross payroll. Returned medicines remain outside saleable inventory, so their cost stays expensed. Collections and supplier payments do not post revenue or cost twice.
4. Wholesale registers a business by licence, with an optional active sales representative, credit limit, discount and contract prices per unit. These terms are set on registration. The account discount applies after contract pricing. Use an open POS counter to bill bulk units, strips or boxes. For prescription orders, use a matching held POS ticket with current pharmacist approval. The existing branch lock and expiry checks apply at settlement.
5. Credit requires a due date and available limit. Use Orders and invoices for full collection and full paid-invoice refunds. The customer ledger reflects status and outstanding amounts. Picking lists and challans download as text after billing. No bank transfers are initiated.

## Acceptance checks

- Confirm retail and unauthorized staff cannot access the API. Switch between pharmacy branches and compare ledgers.
- Submit a January 31 recurring expense and check February month end. Approve once, check payroll and expenses separately and verify retry rejection.
- Receive and return a batch, record a supplier payment and verify overpayment rejection.
- Register a trade customer and try a restricted item, a valid bulk order and an over-limit order. Verify only the valid order decreases stock. Collect and refund the invoice and compare the ledger and report.
- Review the sample documents, financial assumptions and permissions with actual branch users before deployment.
