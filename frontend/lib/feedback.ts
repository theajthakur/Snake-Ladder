import api from './api'

export type FeedbackMode = 'offline' | 'computer' | 'online'

/** Saves player feedback or a feature suggestion on the server. */
export async function submitFeedback(message: string, mode: FeedbackMode): Promise<void> {
  // No retries: a slow answer must not save the same feedback twice
  await api.post('/feedback', { message, mode }, { retries: 0 })
}
