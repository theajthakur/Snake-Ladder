'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { ChoiceGroup, ErrorNote, FIELD, LABEL } from './FormControls'
import GamingButton from './GamingButton'
import { ComputerSwitch, DeviceSwitch } from './LobbyBar'
import LobbyShell from './LobbyShell'
import QuickStartToggle from './QuickStartToggle'
import { getOpenRooms, type OpenRoomInfo } from '@/lib/game'

export interface RoomSettings {
  players: number
  isPublic: boolean
  quickStart: boolean
}

interface OnlineLobbyProps {
  name: string
  onNameChange: (name: string) => void
  onHost: (settings: RoomSettings) => void
  onJoin: (code: string, source: 'code' | 'open_list') => void
  onPlayBot: () => void
  busy: boolean
  error: string | null
}

/** Rooms with a free seat that anyone may join. */
function OpenRooms({ onJoin, onPlayBot, busy }: Pick<OnlineLobbyProps, 'onJoin' | 'onPlayBot' | 'busy'>) {
  // null while loading
  const [rooms, setRooms] = useState<OpenRoomInfo[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    getOpenRooms().then(
      (list) => { setRooms(list); setFailed(false) },
      () => { setRooms([]); setFailed(true) },
    )
  }, [])
  useEffect(load, [load])

  return (
    <section className="border-t border-secondary-800 pt-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-base font-bold">Open rooms</h2>
        <button type="button" onClick={() => { setRooms(null); load() }} disabled={!rooms} className="cursor-pointer border-0 bg-transparent p-0 text-base text-board-400 underline disabled:opacity-50">
          {rooms ? 'Refresh' : 'Loading...'}
        </button>
      </div>
      {rooms?.length === 0 && (
        <p className="text-base leading-relaxed text-secondary-400">
          {failed ? 'We could not load the list. Try again, or' : 'Nobody is waiting right now. Create a room, or'}{' '}
          <button type="button" onClick={onPlayBot} className="cursor-pointer border-0 bg-transparent p-0 text-base text-board-400 underline">play a bot</button>.
        </p>
      )}
      {!!rooms?.length && (
        <ul className="list-none divide-y divide-secondary-800 p-0">
          {rooms.map((room) => (
            <li key={room.game_id} className="flex items-center justify-between gap-4 py-3">
              <span className="min-w-0 text-base">
                <span className="block truncate font-bold">{room.players[0] ?? `Room ${room.game_id}`}</span>
                <span className="text-secondary-400">{room.player_count} of {room.game_size} players</span>
              </span>
              <GamingButton size="sm" theme="secondary" disabled={busy} onClick={() => onJoin(room.game_id, 'open_list')}>Join</GamingButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Creates a room for friends, or joins one. */
export default function OnlineLobby({ name, onNameChange, onHost, onJoin, onPlayBot, busy, error }: OnlineLobbyProps) {
  const [task, setTask] = useState<'create' | 'join'>('create')
  const [settings, setSettings] = useState<RoomSettings>({ players: 2, isPublic: false, quickStart: true })
  const [code, setCode] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (task === 'create') onHost(settings)
    else onJoin(code, 'code')
  }

  return (
    <LobbyShell
      withGuide
      back
      switches={<><ComputerSwitch onClick={onPlayBot} /><DeviceSwitch /></>}
      title="Snake & Ladder multiplayer"
      intro="Create a room and send your friends the link, or join a room that is already open."
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <ChoiceGroup
          label="What would you like to do?"
          value={task}
          onChange={setTask}
          options={[{ value: 'create', label: 'Create a room' }, { value: 'join', label: 'Join a room' }]}
        />
        <div>
          <label htmlFor="nickname" className={LABEL}>Your nickname</label>
          <input id="nickname" type="text" required maxLength={15} value={name} onChange={(e) => onNameChange(e.target.value)} className={FIELD} />
          <p className="mt-2 text-sm leading-relaxed text-secondary-400">If you win, it can appear on the <a href="/leaderboard" target="_blank" className="text-secondary-300 underline underline-offset-4">leaderboard</a>.</p>
        </div>

        {task === 'create' ? (
          <>
            <ChoiceGroup
              label="Players"
              value={settings.players}
              onChange={(players) => setSettings({ ...settings, players })}
              options={[2, 3, 4].map((n) => ({ value: n, label: String(n) }))}
            />
            <ChoiceGroup
              label="Who can join?"
              value={settings.isPublic}
              onChange={(isPublic) => setSettings({ ...settings, isPublic })}
              options={[{ value: false, label: 'Friends only' }, { value: true, label: 'Anyone' }]}
            />
            <QuickStartToggle checked={settings.quickStart} onChange={(quickStart) => setSettings({ ...settings, quickStart })} />
          </>
        ) : (
          <div>
            <label htmlFor="code" className={LABEL}>Invite code</label>
            <input id="code" type="text" required autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className={FIELD} />
          </div>
        )}

        {error && <ErrorNote>{error}</ErrorNote>}
        <GamingButton type="submit" size="xl" disabled={busy} className="w-full">
          {busy ? 'One moment...' : task === 'create' ? 'Create room' : 'Join room'}
        </GamingButton>
        {task === 'join' && <OpenRooms onJoin={onJoin} onPlayBot={onPlayBot} busy={busy} />}
      </form>
    </LobbyShell>
  )
}
