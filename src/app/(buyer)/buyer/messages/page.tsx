import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Select, Textarea } from "@/components/ui/form-field";
import { MessageComposer } from "@/components/forms/message-composer";
import { requireRole } from "@/server/auth/dal";
import { startConversationAction } from "@/server/actions/messages";
import { getBuyerListingOptions } from "@/server/queries/buyer";
import {
  getConversationDetail,
  getConversations,
  markConversationRead,
} from "@/server/queries/messages";
import { formatDateTime, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ c?: string }>;

export default async function BuyerMessagesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("BUYER");
  const params = await searchParams;
  const [conversations, listings] = await Promise.all([
    getConversations(user.id),
    getBuyerListingOptions(),
  ]);

  const activeId = conversations.some((conversation) => conversation.id === params.c)
    ? params.c
    : conversations[0]?.id;
  const active = activeId ? await getConversationDetail(activeId, user.id) : null;

  if (active) await markConversationRead(active.id, user.id);

  const newConversationForm =
    listings.length > 0 ? (
      <form action={startConversationAction} className="space-y-3">
        <FormField label="Residence" htmlFor="new-conversation-listing">
          <Select id="new-conversation-listing" name="listingId" required>
            {listings.map((listing) => (
              <option key={listing.value} value={listing.value}>
                {listing.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Opening message" htmlFor="new-conversation-message">
          <Textarea
            id="new-conversation-message"
            name="message"
            rows={3}
            placeholder="I would like to arrange a private viewing…"
          />
        </FormField>
        <Button type="submit" size="sm" className="w-full">
          Start conversation
        </Button>
      </form>
    ) : null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Direct line
        </p>
        <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Messages</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
          Private conversations with sellers and advisors about the residences you are pursuing.
        </p>
      </header>

      {conversations.length === 0 ? (
        <Card>
          <EmptyState
            title="No conversations yet"
            description="Choose a residence below and send a message. The seller or advisor will reply here."
          />
          {newConversationForm ? (
            <CardBody className="mx-auto w-full max-w-md border-t border-outline-variant pt-6">
              {newConversationForm}
            </CardBody>
          ) : null}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="grid lg:grid-cols-[320px_1fr]">
            <aside className="border-b border-outline-variant lg:border-b-0 lg:border-r">
              <div className="max-h-[340px] overflow-y-auto lg:max-h-[560px]">
                {conversations.map((conversation) => {
                  const unread = conversation.id === activeId ? 0 : conversation.unread;
                  return (
                    <Link
                      key={conversation.id}
                      href={`/buyer/messages?c=${conversation.id}`}
                      className={cn(
                        "flex gap-3 border-b border-outline-variant/60 px-4 py-3.5 transition-colors hover:bg-surface-container-low",
                        conversation.id === activeId && "bg-surface-container-low",
                      )}
                    >
                      <Avatar
                        name={conversation.counterpart.name}
                        src={conversation.counterpart.avatarUrl}
                        size={40}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-semibold">
                            {conversation.counterpart.name}
                          </p>
                          <span className="shrink-0 text-[0.6rem] text-secondary">
                            {timeAgo(conversation.lastMessageAt)}
                          </span>
                        </div>
                        {conversation.listing ? (
                          <p className="mt-0.5 truncate text-[0.68rem] text-tertiary">
                            {conversation.listing.title}
                          </p>
                        ) : null}
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate text-[0.72rem] text-secondary">
                            {conversation.lastMessageFromMe ? "You: " : ""}
                            {conversation.lastMessage}
                          </p>
                          {unread > 0 ? (
                            <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-tertiary px-1.5 py-0.5 text-[0.6rem] font-semibold text-white">
                              {unread > 9 ? "9+" : unread}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
              {newConversationForm ? (
                <details className="border-t border-outline-variant px-4 py-3">
                  <summary className="cursor-pointer text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-secondary hover:text-primary">
                    New conversation
                  </summary>
                  <div className="mt-3">{newConversationForm}</div>
                </details>
              ) : null}
            </aside>

            <section className="flex min-h-[480px] flex-col">
              {active ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={active.counterpart.name}
                        src={active.counterpart.avatarUrl}
                        size={42}
                      />
                      <div>
                        <p className="text-sm font-semibold">{active.counterpart.name}</p>
                        <p className="text-[0.68rem] text-secondary">
                          {active.counterpart.roleTitle ?? "Seller"}
                          {active.listing ? ` · ${active.listing.title}` : ""}
                        </p>
                      </div>
                    </div>
                    {active.listing ? (
                      <Button
                        href={`/buyer/viewings?listingId=${active.listing.id}`}
                        variant="ghost"
                        size="sm"
                      >
                        <CalendarDays className="size-3.5" />
                        Schedule tour
                      </Button>
                    ) : null}
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-5">
                    {active.messages.length === 0 ? (
                      <p className="py-10 text-center text-xs text-secondary">
                        No messages yet. Say hello to start the conversation.
                      </p>
                    ) : (
                      active.messages.map((message) => (
                        <div
                          key={message.id}
                          className={cn(
                            "flex flex-col",
                            message.mine ? "items-end" : "items-start",
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                              message.mine
                                ? "rounded-br-md bg-primary text-surface"
                                : "rounded-bl-md bg-surface-container text-on-surface",
                            )}
                          >
                            {message.body}
                          </div>
                          <span className="mt-1 text-[0.6rem] text-secondary">
                            {message.mine ? "You" : message.senderName} ·{" "}
                            {formatDateTime(message.createdAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <MessageComposer conversationId={active.id} />
                </>
              ) : (
                <EmptyState
                  title="Select a conversation"
                  description="Choose a conversation from the list to continue the discussion."
                />
              )}
            </section>
          </div>
        </Card>
      )}
    </div>
  );
}
