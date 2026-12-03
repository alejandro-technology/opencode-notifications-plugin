export interface SessionClient {
  session: {
    get(args: { path: { id: string } }): Promise<{ data?: { parentID?: string | null } } | undefined>
  }
}

export async function isSubagentSession(client: SessionClient, sessionID: string): Promise<boolean | undefined> {
  const res = await client.session.get({ path: { id: sessionID } }).catch(() => undefined)
  if (!res?.data) return undefined
  return Boolean(res.data.parentID)
}
