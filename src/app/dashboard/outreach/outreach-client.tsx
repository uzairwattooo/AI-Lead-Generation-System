"use client";

import * as React from "react";
import { Eye, FileDown, Mail, RefreshCw, Send } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { LeadOperations } from "@/components/operations/lead-operations";
import { EmailConceptAttachment } from "@/components/outreach/email-concept-attachment";
import { EmailHtmlPreview } from "@/components/outreach/email-html-preview";
import { OutreachBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApproveOutreachMessage, useOutreach, useRegenerateEmail } from "@/hooks/use-lead-data";
import { OUTREACH_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { OutreachRecord, OutreachStatus } from "@/types";

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: "all", label: "All" },
  { value: "email_draft_ready", label: OUTREACH_STATUS_LABELS.email_draft_ready },
  { value: "awaiting_approval", label: OUTREACH_STATUS_LABELS.awaiting_approval },
  { value: "queued", label: OUTREACH_STATUS_LABELS.queued },
  { value: "awaiting_reply", label: OUTREACH_STATUS_LABELS.awaiting_reply },
  { value: "outreach_failed", label: OUTREACH_STATUS_LABELS.outreach_failed },
  { value: "outreach_blocked", label: OUTREACH_STATUS_LABELS.outreach_blocked },
  { value: "initial_email_sent", label: OUTREACH_STATUS_LABELS.initial_email_sent },
  { value: "follow_up_1", label: OUTREACH_STATUS_LABELS.follow_up_1 },
  { value: "follow_up_2", label: OUTREACH_STATUS_LABELS.follow_up_2 },
  { value: "follow_up_3", label: OUTREACH_STATUS_LABELS.follow_up_3 },
  { value: "replied", label: OUTREACH_STATUS_LABELS.replied },
  { value: "interested", label: OUTREACH_STATUS_LABELS.interested },
  { value: "not_interested", label: OUTREACH_STATUS_LABELS.not_interested },
  { value: "do_not_contact", label: OUTREACH_STATUS_LABELS.do_not_contact },
  { value: "calling_queue", label: OUTREACH_STATUS_LABELS.calling_queue },
  { value: "meeting_booked", label: OUTREACH_STATUS_LABELS.meeting_booked },
  { value: "needs_human_review", label: OUTREACH_STATUS_LABELS.needs_human_review },
];

const OFFER_OPTIONS = [
  { value: "new", label: "New website" },
  { value: "improve", label: "Website improvement" },
  { value: "review", label: "Needs review" },
] as const;

function offerCategory(record: OutreachRecord) {
  if (record.auditBlockReason) return "review";
  if (record.auditStatus === "website_missing") return "new";
  if (
    (record.auditStatus === "audit_completed" && record.auditReportAvailable) ||
    (record.outreachIncludeConcept && record.visualConceptReady)
  ) return "improve";
  return "review";
}

function offerLabel(record: OutreachRecord) {
  return OFFER_OPTIONS.find((option) => option.value === offerCategory(record))?.label;
}

export function OutreachClient() {
  const { data, isPending, isError, error, refetch } = useOutreach();
  const approveMessage = useApproveOutreachMessage();
  const [tab, setTab] = React.useState("all");
  const [offer, setOffer] = React.useState("all");
  const [previewId, setPreviewId] = React.useState<string | null>(null);
  const preview=(data??[]).find(record=>record.id===previewId)??null;
  const setPreview=(record:OutreachRecord|null)=>setPreviewId(record?.id??null);
  const regenerateEmail = useRegenerateEmail(preview?.leadId ?? "");

  const offerRecords = (data ?? []).filter(
    (record) => offer === "all" || offerCategory(record) === offer,
  );
  const records = offerRecords.filter(
    (record) => tab === "all" || record.status === (tab as OutreachStatus),
  );
  const pendingMessage = preview?.messages.find((message) => message.status === "awaiting_approval");

  return (
    <>
      <PageHeader
        title="Outreach"
        description="Approved leads and the progress of their email sequences. Emails that require approval are not sent until you review them."
      />

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          {STATUS_TABS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
              {item.value !== "all" ? (
                <span className="tabular-nums opacity-60">
                  {offerRecords.filter((record) => record.status === item.value).length}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <label className="mb-4 flex flex-wrap items-center gap-2 text-sm font-medium">
        Website offer
        <select
          className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5"
          value={offer}
          onChange={(event) => setOffer(event.target.value)}
        >
          <option value="all">All offers</option>
          {OFFER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </label>

      <Card>
        {isPending ? (
          <TableSkeleton rows={6} columns={7} />
        ) : isError ? (
          <ErrorState
            title="Outreach records could not be loaded"
            description={error instanceof Error ? error.message : undefined}
            onRetry={() => void refetch()}
          />
        ) : records.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="Nothing in this stage"
            description={offer === "all" ? "Outreach records for this stage will appear here." : "Try another offer or stage."}
          />
        ) : (
          <TableWrapper>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Offer / audit</TableHead>
                  <TableHead>Last contacted</TableHead>
                  <TableHead>Next action</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">{record.companyName}</TableCell>
                    <TableCell className="min-w-52 max-w-80 break-all text-xs">
                      {record.email ?? <span className="text-[var(--app-text-subtle)]">No email</span>}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <OutreachBadge status={record.status} />
                        {record.requiresApproval ? <Badge tone="warning">Approval required</Badge> : null}
                      </span>
                      {record.adminNotificationStatus?<p className="mt-1 text-[11px] text-[var(--app-text-muted)]">Admin notification: {record.adminNotificationStatus}</p>:null}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-1">
                        <Badge tone={record.auditStatus === "audit_completed" ? "success" : record.auditStatus === "audit_failed" ? "danger" : record.auditStatus === "audit_needs_review" ? "warning" : "neutral"}>
                          {record.auditStatus === "website_missing" ? "Website missing" : record.auditStatus.replace(/_/g, " ")}
                        </Badge>
                        <span className="text-xs font-medium">{offerLabel(record)}</span>
                        {record.auditScore !== null ? <span className="text-xs tabular-nums">{record.auditScore}</span> : null}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-[var(--app-text-muted)]">
                      {formatDateTime(record.lastContactedAt)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-[var(--app-text-muted)]">
                      {formatDateTime(record.nextActionAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setPreview(record)}>
                        <Eye aria-hidden />
                        {record.status==="queued"||record.status==="outreach_failed"?"Review / retry":"Review email"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableWrapper>
        )}
      </Card>

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{preview?.companyName}</DialogTitle>
            <DialogDescription>
              {preview ? `${preview.email ?? "No email address"} · ${offerLabel(preview)} · ${OUTREACH_STATUS_LABELS[preview.status]}` : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            {preview?<details open={["queued","outreach_failed","outreach_blocked"].includes(preview.status)}><summary className="cursor-pointer text-xs font-medium">Processing, retries &amp; admin notification</summary><div className="mt-2"><LeadOperations leadId={preview.leadId}/></div></details>:null}
            {preview?.auditBlockReason ? (
              <div className="rounded-md border border-amber-warn-100 bg-amber-warn-50 p-3 text-xs text-amber-warn-700 dark:border-amber-warn-700 dark:bg-amber-warn-700/20 dark:text-amber-warn-100">
                <p className="font-semibold">Blocked reason</p>
                <p className="mt-1">{preview.auditBlockReason}</p>
              </div>
            ) : null}
            {preview?.auditReportAvailable ? (
              <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border)] p-3">
                <div className="min-w-0"><p className="text-xs font-medium">{preview.auditReportFilename ?? "Website audit report"}</p><p className="text-[11px] text-[var(--app-text-muted)]">Prepared internally. Sent only when the client requests the report.</p></div>
                <Button asChild variant="secondary" size="sm"><a href={`/api/leads/${preview.leadId}/audit-report`} target="_blank" rel="noopener noreferrer"><FileDown aria-hidden />Preview PDF</a></Button>
              </div>
            ) : null}
            {preview?.messages.length === 0 ? (
              <EmptyState
                title="No message generated yet"
                description="The Outreach Agent has not written an email for this lead."
              />
            ) : (
              preview?.messages.map((message) => (
                <article key={message.id} className="rounded-md border border-[var(--app-border)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--app-text-subtle)]">
                      {message.step.replace(/_/g, " ")}
                    </span>
                    <Badge
                      tone={
                        message.status === "sent"
                          ? "success"
                          : message.status === "failed"
                            ? "danger"
                            : message.status === "awaiting_approval"
                              ? "warning"
                              : "neutral"
                      }
                    >
                      {message.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm font-medium">{message.subject}</p>
                  <EmailHtmlPreview
                    html={message.htmlBody}
                    plainText={message.body}
                    title={`${preview.companyName} email preview`}
                  />
                  {preview.outreachIncludeConcept && message.step === "initial" ? (
                    <EmailConceptAttachment leadId={preview.leadId} version={preview.visualConceptJobId} available={Boolean(preview.visualConceptReady)} sent={message.status === "sent"} />
                  ) : null}
                  {message.sentAt ? (
                    <p className="mt-2 text-[11px] text-[var(--app-text-subtle)]">
                      Sent {formatDateTime(message.sentAt)}
                    </p>
                  ) : null}
                </article>
              ))
            )}
            {preview?.gmailMessageId ? <p className="text-[11px] text-[var(--app-text-subtle)]">Gmail message {preview.gmailMessageId} · thread {preview.gmailThreadId ?? "pending"}</p> : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setPreview(null)}>
              Close
            </Button>
            {preview && pendingMessage ? (
              <>
                <Button variant="secondary" loading={regenerateEmail.isPending} onClick={() => regenerateEmail.mutate()}><RefreshCw aria-hidden />Regenerate</Button>
                <Button
                  loading={approveMessage.isPending}
                  disabled={
                    !preview.email || Boolean(preview.gmailMessageId) || !(
                      preview.auditStatus === "website_missing" ||
                      (preview.auditStatus === "audit_completed" && preview.auditReportAvailable) ||
                      (preview.outreachIncludeConcept && preview.visualConceptReady)
                    )
                  }
                  onClick={() =>
                    approveMessage.mutate(
                      { outreachId: preview.id, messageId: pendingMessage.id },
                    )
                  }
                >
                  <Send aria-hidden />
                  Approve and send
                </Button>
              </>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
