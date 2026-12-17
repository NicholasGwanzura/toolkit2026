# Documentation screens

44 screenshots from a production build with fake data, made by capture_screens.ts.

| No | File | Route | Role | Caption |
|---|---|---|---|---|
| 01 | 01_public_home_top.png | `/` | public | The public home page with the registry search and sign in links. |
| 02 | 02_public_signin_empty.png | `/login` | public | The sign in page before anything is typed. |
| 03 | 03_public_join_chooser.png | `/join` | public | The sign up path chooser where a visitor picks technician, student or another role. |
| 04 | 04_public_signup_technician_filled.png | `/join/technician` | public | The technician sign up form filled in with sample details. |
| 05 | 05_public_verify_technician_found.png | `/verify-technician` | public | A registered technician found by registration number, showing a valid status. |
| 06 | 06_public_verify_coc_valid.png | `/verify-coc` | public | A certificate of conformity that checks out as valid after scanning its link. |
| 07 | 07_public_directory_filtered.png | `/verify-technician` | public | The public technician directory with the sub sector and area filters applied. |
| 08 | 08_technician_resources_page.png | `/resources` | technician | The Resources page as seen by a signed in member. The old public library address now sends visitors here and it is for members only. |
| 09 | 09_technician_dashboard_overview.png | `/dashboard` | technician | The technician dashboard with jobs, gas use and compliance status. |
| 10 | 10_technician_sizing_step1_job.png | `/sizing-tool` | technician | Sizing tool step 1 where the technician picks the job type and room size. |
| 11 | 11_technician_sizing_step2_climate_picker.png | `/sizing-tool` | technician | Sizing tool step 2 with the province and town climate picker open to choose the site. |
| 12 | 12_technician_sizing_result_summary.png | `/sizing-tool` | technician | Sizing tool result with the recommended capacity and the load breakdown. |
| 13 | 13_technician_sizing_pt_chart.png | `/sizing-tool` | technician | The pressure and temperature chart for a chosen refrigerant. |
| 14 | 14_technician_toolkit_gas_register.png | `/field-toolkit` | technician | The field toolkit gas register listing recent refrigerant log entries. |
| 15 | 15_technician_gas_log_entry_filled.png | `/field-toolkit` | technician | A gas log entry drawer filled in before saving. |
| 16 | 16_technician_job_planner_new_job.png | `/field-operations` | technician | The job planner with the new job flow open on its first step. |
| 17 | 17_technician_toolkit_offline_banner_mobile.png | `/field-toolkit` | technician | Mobile view of the field toolkit with the offline banner showing that entries are saved on the device. |
| 18 | 18_technician_coc_request_step3_review.png | `/jobs/request-coc` | technician | The last of three steps to request a certificate of conformity, where the technician reviews and certifies. |
| 19 | 19_technician_safety_incident_report.png | `/safety-center` | technician | The safety centre incident report form filled in with sample details. |
| 20 | 20_technician_learning_hub.png | `/learn` | technician | The learning hub listing courses and upcoming training sessions. |
| 21a | 21a_technician_certifications_page.png | `/certifications` | technician | The certifications page with course certificates and training history. The National Certificate and ID card are not on this page, see the next two files. |
| 21b | 21b_technician_national_certificate_qr.png | `/api/technicians/{id}/national-certificate/pdf?kind=certificate` | technician | The National Certificate of Competency PDF with its QR code for public verification. Shown on the technician profile as a download, and drawn from the stored record. |
| 21c | 21c_technician_national_id_card.png | `/api/technicians/{id}/national-certificate/pdf?kind=id_card` | technician | The technician ID card PDF, front side, with the serial that is verified through the public page. |
| 22 | 22_technician_refrigerant_detail.png | `/refrigerants/1` | technician | The refrigerant database detail page for the propane refrigerant with safety and environmental data. |
| 23 | 23_student_dashboard_overview.png | `/dashboard` | student | The student dashboard with enrolled courses and learning progress. |
| 24 | 24_supplier_dashboard_overview.png | `/dashboard` | supplier | The supplier dashboard with sales, reorders and compliance status. |
| 25 | 25_supplier_verify_buyer_result_found.png | `/suppliers/verify-buyer` | supplier | Buyer lookup showing a registered technician who may be sold refrigerant. |
| 26 | 26_supplier_gas_reorder_step3_review.png | `/suppliers/reorder` | supplier | The last of three steps to reorder gas, where the supplier reviews before sending for approval. |
| 27 | 27_supplier_compliance_certificates_form.png | `/supplier-compliance` | supplier | The supplier compliance certificates form filled in before it is submitted. |
| 28 | 28_trainer_plan_training_step3_review.png | `/learn` | trainer | The last of three steps to plan a training session before it is sent for HEVACRAZ approval. |
| 29 | 29_trainer_course_editor.png | `/learn/manage/00000000-0000-4000-8000-000000000303` | trainer | The course editor with modules and exam questions for a draft course. |
| 30 | 30_nou_dashboard_overview.png | `/nou-dashboard` | nou | The National Ozone Unit dashboard with compliance figures for the programme. |
| 31 | 31_nou_registration_approvals_list.png | `/nou/applications` | nou | Registrations that HEVACRAZ has recommended and that now wait for the NOU decision. |
| 32 | 32_nou_review_modal_final_decision.png | `/nou/applications` | nou | The final step of the review where the NOU officer records an approve or reject decision. |
| 33 | 33_nou_reorder_approvals_list.png | `/suppliers/approvals` | nou | Gas reorder requests waiting for the NOU stage of approval. |
| 34 | 34_admin_dashboard_overview.png | `/dashboard` | admin | The administrator dashboard with registry totals and items that need attention. |
| 35 | 35_admin_applications_review_step1.png | `/admin/applications` | admin | Registration applications with the three step review open on its first step. |
| 36 | 36_admin_technician_registry_list.png | `/technician-registry` | admin | The technician registry in list view with status and expiry dates. |
| 37 | 37_admin_technician_profile_national_certificate.png | `/technician-registry/0304c1e2-3dfe-40e1-a102-58fb0166304e` | admin | A technician profile scrolled to the National Certificate and ID card panel. |
| 38 | 38_admin_supplier_compliance_review.png | `/admin/supplier-compliance` | admin | A supplier compliance certificate request open for administrator review. |
| 39 | 39_admin_training_approvals.png | `/admin/trainings` | admin | Training sessions submitted by trainers that wait for approval. |
| 40 | 40_admin_reporting_panel.png | `/admin/reporting` | admin | The reporting panel with registry and refrigerant figures and the export button. |
| 41 | 41_admin_audit_trail.png | `/admin/audit-trail` | admin | The audit trail listing who changed what and when. |
| 42 | 42_admin_invites.png | `/admin/invites` | admin | Invites that administrators have sent, with their role and expiry. |
