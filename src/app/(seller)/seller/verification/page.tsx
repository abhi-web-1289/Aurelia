import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck2, ShieldCheck } from "lucide-react";
import { VerificationForm } from "@/components/forms/verification-form";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/server/auth/dal";
import { getSellerKyc } from "@/server/queries/seller";
import { KYC_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "KYC & Deed Verification" };
export const dynamic = "force-dynamic";

export default async function SellerVerificationPage() {
  const user = await requireRole("SELLER");
  const submissions = await getSellerKyc(user.id);
  const latest = submissions[0];
  const status = latest?.status ?? "NOT_SUBMITTED";
  const canSubmit = !latest || latest.status === "REJECTED";
  const history = submissions.slice(1);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Trust &amp; compliance
        </p>
        <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">KYC &amp; deed verification</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
          Verify your identity and ownership documents to unlock priority placement, verified
          badges and faster buyer trust.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Verification status"
              description="Your latest submission and its review outcome."
              action={
                <StatusBadge
                  status={status}
                  label={
                    KYC_STATUS_LABELS[status as keyof typeof KYC_STATUS_LABELS] ?? status
                  }
                />
              }
            />
            <CardBody className="space-y-4">
              {latest ? (
                <>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        ID type
                      </dt>
                      <dd className="mt-1 text-sm font-medium">{latest.idType}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Masked ID number
                      </dt>
                      <dd className="mt-1 text-sm font-medium">{latest.idNumberMasked}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Ownership document
                      </dt>
                      <dd className="mt-1 text-sm font-medium">
                        {latest.ownershipDocType ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Property address
                      </dt>
                      <dd className="mt-1 text-sm font-medium">
                        {latest.propertyAddress ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Submitted
                      </dt>
                      <dd className="mt-1 text-sm font-medium">{formatDate(latest.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Reviewed
                      </dt>
                      <dd className="mt-1 text-sm font-medium">
                        {latest.reviewedAt ? formatDate(latest.reviewedAt) : "Awaiting review"}
                        {latest.reviewer ? ` · ${latest.reviewer.name}` : ""}
                      </dd>
                    </div>
                  </dl>

                  {latest.notes ? (
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5">
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Reviewer notes
                      </p>
                      <p className="mt-1 text-[0.8rem] leading-relaxed text-secondary">
                        {latest.notes}
                      </p>
                    </div>
                  ) : null}

                  {latest.documents.length > 0 ? (
                    <div>
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Uploaded documents
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {latest.documents.map((document) => (
                          <li key={document.id}>
                            <Link
                              href={`/files/${document.fileId}`}
                              className="inline-flex items-center gap-2 text-sm text-tertiary hover:text-primary"
                            >
                              <FileCheck2 className="size-4" />
                              {document.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="text-sm leading-relaxed text-secondary">
                  You have not submitted verification yet. Complete the form below with your NID
                  and ownership documents to begin the review.
                </p>
              )}
            </CardBody>
          </Card>

          {canSubmit ? (
            <Card>
              <CardHeader
                title={latest ? "Resubmit verification" : "Submit verification"}
                description="Upload a clear copy of your identity and ownership documents."
              />
              <CardBody>
                <VerificationForm />
              </CardBody>
            </Card>
          ) : (
            <Card>
              <CardBody className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tertiary-light text-tertiary">
                  <ShieldCheck className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    {latest?.status === "PENDING"
                      ? "Your documents are under review"
                      : "Your account is verified"}
                  </p>
                  <p className="mt-1 text-[0.8rem] leading-relaxed text-secondary">
                    {latest?.status === "PENDING"
                      ? "Our compliance team usually responds within two business days. You will be notified in-app once a decision is made."
                      : "Your identity and ownership documents have been approved. No further action is required."}
                  </p>
                </div>
              </CardBody>
            </Card>
          )}

          {history.length > 0 ? (
            <Card>
              <CardHeader
                title="Submission history"
                description="Previous verification attempts and their outcomes."
              />
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Submitted</Th>
                    <Th>ID type</Th>
                    <Th>Document</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((submission) => (
                    <tr key={submission.id}>
                      <Td className="whitespace-nowrap text-xs">
                        {formatDate(submission.createdAt)}
                      </Td>
                      <Td className="text-xs">{submission.idType}</Td>
                      <Td className="text-xs">{submission.ownershipDocType ?? "—"}</Td>
                      <Td>
                        <StatusBadge
                          status={submission.status}
                          label={
                            KYC_STATUS_LABELS[
                              submission.status as keyof typeof KYC_STATUS_LABELS
                            ] ?? submission.status
                          }
                        />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-6 self-start">
          <Card>
            <CardHeader title="What you need" />
            <CardBody>
              <ul className="space-y-3 text-[0.8rem] leading-relaxed text-secondary">
                <li>
                  <strong className="text-on-surface">Government ID.</strong> Smart NID, passport
                  or company registration for corporate owners.
                </li>
                <li>
                  <strong className="text-on-surface">Ownership proof.</strong> Title deed,
                  mutation khatian or allotment letter for the property being listed.
                </li>
                <li>
                  <strong className="text-on-surface">Clear scans.</strong> PDF or image under
                  2 MB; all four corners visible and text readable.
                </li>
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Why verify?" />
            <CardBody>
              <ul className="space-y-2 text-[0.8rem] leading-relaxed text-secondary">
                <li>Verified badge on your public listings.</li>
                <li>Priority placement in search and recommendations.</li>
                <li>Faster payouts and eligibility for featured listings.</li>
                <li>Buyers see that ownership documents are checked.</li>
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <p className="text-[0.72rem] leading-relaxed text-secondary">
                Documents are stored privately and are only accessible to you and authorised
                verification officers. They are never shown on your public listings.
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
