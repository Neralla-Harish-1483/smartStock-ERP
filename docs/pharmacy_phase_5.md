# Phase 5 workforce and payroll review

## Impact and status

Implemented locally for pharmacy branches. Retail keeps the existing storefront. The local database migration is applied. No production deployment or real payroll processing occurred. Phase 6 awaits review.

## Files and storage

- DataBase-Tables/migrations/pharmacy_phase_5.sql adds branch employees, shifts, workdays, leave, advances, payslips, salary expenses and staff events. Apply after Phase 4 before starting the updated API. Events and salary expenses have database protections against modification.
- backend-fastapi/app contains pharmacy_workforce.py in databasemodels, models, services and routes, plus services/workforce_access.py. Integration points include main.py, pharmacy and store_orders routes, login_service, pharmacy_sales and store_orders_service.
- frontend/src includes app routes, login and home integration, the storefront service and components/pharmacy workforce, dashboard, nav, billing, workspace and racks.
- Backend coverage includes tests/test_workforce.py, test_pharmacy.py, test_stores_crud.py and test_store_orders.py.

## API and screens

Use authenticated GET /stores/{store_code}/pharmacy/workforce?month=YYYY-MM. POST under this path to employees, employees/{id}, employees/{id}/status, shifts, attendance, leave, leave/{id}, advances, payroll, payroll/{id}/approve and payroll/{id}/pay. Salary periods use the first of the month.

1. Team assigns an employee code in the selected branch. Choose a role and adjust permissions. A linked active staff username enables access. Unlinked records have no login. Prescription review requires separate reviewer authorization.
2. Attendance creates shift templates and schedules up to 31 days. Record actual times one day at a time. Overnight shifts wrap at midnight. Breaks reduce worked time. Overtime is time above scheduled working minutes.
3. Leave records paid or unpaid requests. A different authorized user decides an employee's own request.
4. Payroll records advances, prepares or replaces individual monthly drafts, approves expenses and records payment references. Select a previous month for salary history. Reports and payslips download as plain text. Payment tracking does not transfer funds.
5. Activity shows attendance, minutes, overtime, linked user sale counts and the latest 200 branch events in the selected month.

## Rules for review

Monthly basic pay uses employed calendar days less absence and unpaid leave, divided by calendar days in the month. Unscheduled days count for monthly pay. Daily basic uses present days and paid leave. Both prorate monthly allowances by payable days over calendar days. Incentives and overtime increase gross. Advances and manually entered statutory and other deductions reduce net. No automatic statutory rates are assumed.

Pending leave and unresolved scheduled days block processing. Review all attendance before approval, particularly for the current month. Approval recalculates the draft, locks the employee period and posts gross once. The dashboard uses these expenses. Payment does not repost them. Employees cannot approve or record their own payment. Reactivation restores continuous employment across unlocked periods.

## Verification

- 46 backend tests passed across the four suites. Cases include overnight work, daily paid leave, stale approval, access restrictions, duplicate payment, one expense and locked attendance.
- Local PostgreSQL exercised employee creation through payment and verified rollback.
- Angular production build passed with warnings. Headless Chrome used simulated responses on Team, Attendance and Leave at 390 px and Payroll and Activity at 1280 px.
- Remaining acceptance check with real branch accounts is to compare owner and employee visibility, verify the payroll assumptions and inspect downloaded records before live use.
