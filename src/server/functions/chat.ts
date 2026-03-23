import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { chatThreads, chatMessages, chatComponents } from '../db/schema'
import { eq, desc, asc } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { processAgentMessage } from '../agent'

// ─── List all threads ────────────────────────────────────────────────────────

export const getThreads = createServerFn({ method: 'GET' }).handler(
  async () => {
    return db.query.chatThreads.findMany({
      orderBy: [desc(chatThreads.updatedAt)],
    })
  },
)

// ─── Get thread with messages and components ─────────────────────────────────

export const getThread = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    const thread = await db.query.chatThreads.findFirst({
      where: eq(chatThreads.id, id),
    })
    if (!thread) return null

    const messages = await db.query.chatMessages.findMany({
      where: eq(chatMessages.threadId, id),
      orderBy: [asc(chatMessages.createdAt)],
    })

    // Fetch components for each message
    const messagesWithComponents = await Promise.all(
      messages.map(async (msg) => {
        const components = await db.query.chatComponents.findMany({
          where: eq(chatComponents.messageId, msg.id),
          orderBy: [asc(chatComponents.sortOrder)],
        })
        return { ...msg, components }
      }),
    )

    return { ...thread, messages: messagesWithComponents }
  })

// ─── Create thread ───────────────────────────────────────────────────────────

export const createThread = createServerFn({ method: 'POST' })
  .inputValidator((input: { title: string }) => input)
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(chatThreads).values({
      id,
      title: data.title,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.chatThreads.findFirst({ where: eq(chatThreads.id, id) })
  })

// ─── Send message (the key chat function) ────────────────────────────────────

export const sendMessage = createServerFn({ method: 'POST' })
  .inputValidator((input: { threadId: string; content: string }) => input)
  .handler(async ({ data }) => {
    const now = Date.now()

    // 1. Insert user message
    const userMsgId = nanoid()
    await db.insert(chatMessages).values({
      id: userMsgId,
      threadId: data.threadId,
      role: 'user',
      contentMarkdown: data.content,
      createdAt: now,
    })

    // 2. Call agent (mock or live based on VITE_AGENT_MODE)
    const agentResponse = await processAgentMessage(data.content)

    // 3. Insert assistant message
    const assistantMsgId = nanoid()
    await db.insert(chatMessages).values({
      id: assistantMsgId,
      threadId: data.threadId,
      role: 'assistant',
      contentMarkdown: agentResponse.markdown,
      createdAt: now + 1,
    })

    // 4. Insert chat components for each component ref
    for (let i = 0; i < agentResponse.components.length; i++) {
      const comp = agentResponse.components[i]
      await db.insert(chatComponents).values({
        id: nanoid(),
        messageId: assistantMsgId,
        sortOrder: i,
        componentType: comp.type,
        entityType: comp.entityType ?? null,
        entityId: comp.entityId ?? null,
        configJson: comp.config ? JSON.stringify(comp.config) : null,
        actionsJson: comp.actions ? JSON.stringify(comp.actions) : null,
        createdAt: now + 1,
      })
    }

    // 5. Update thread's updatedAt
    await db
      .update(chatThreads)
      .set({ updatedAt: now + 1 })
      .where(eq(chatThreads.id, data.threadId))

    // 6. Return full thread with new messages
    const thread = await db.query.chatThreads.findFirst({
      where: eq(chatThreads.id, data.threadId),
    })

    const messages = await db.query.chatMessages.findMany({
      where: eq(chatMessages.threadId, data.threadId),
      orderBy: [asc(chatMessages.createdAt)],
    })

    const messagesWithComponents = await Promise.all(
      messages.map(async (msg) => {
        const components = await db.query.chatComponents.findMany({
          where: eq(chatComponents.messageId, msg.id),
          orderBy: [asc(chatComponents.sortOrder)],
        })
        return { ...msg, components }
      }),
    )

    return { ...thread!, messages: messagesWithComponents }
  })

// ─── Delete thread (cascade messages + components) ───────────────────────────

export const deleteThread = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    // Get all message IDs in this thread
    const messages = await db.query.chatMessages.findMany({
      where: eq(chatMessages.threadId, id),
    })

    // Delete components for each message
    for (const msg of messages) {
      await db
        .delete(chatComponents)
        .where(eq(chatComponents.messageId, msg.id))
    }

    // Delete messages
    await db.delete(chatMessages).where(eq(chatMessages.threadId, id))

    // Delete thread
    await db.delete(chatThreads).where(eq(chatThreads.id, id))

    return { success: true }
  })
