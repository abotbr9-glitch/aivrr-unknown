import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Body, Btn, Card, Chip, Field, Screen } from '../components/ui';
import { useStore } from '../store';
import { colors, spacing } from '../theme';

export function TheoriesScreen() {
  const s = useStore();
  const [title, setTitle] = useState(''); const [body, setBody] = useState('');
  const [spoiler, setSpoiler] = useState(true); const [msg, setMsg] = useState('');
  const publish = () => {
    if (title.trim().length < 4 || body.trim().length < 10) {
      setMsg(s.lang === 'ar' ? 'العنوان 4 أحرف والنظرية 10 أحرف على الأقل.' : 'Title needs 4+ and theory 10+ characters.');
      return;
    }
    s.update({ theories: [{ id: `th-${Date.now()}`, title: title.trim(), body: body.trim(),
      author: s.username || 'investigator', votes: 0, createdAt: Date.now(), spoiler }, ...s.theories] });
    setTitle(''); setBody(''); setMsg(s.t.saved);
  };
  return (
    <Screen title={s.t.theories}>
      <Card>
        <Field label={s.t.theoryTitle} value={title} onChangeText={setTitle} />
        <Field label={s.t.writeTheory} value={body} onChangeText={setBody} placeholder={s.t.theoryBody} multiline />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm }}>
          <Body>{s.t.spoiler}</Body>
          <Switch value={spoiler} onValueChange={setSpoiler} trackColor={{ true: colors.gold }} />
        </View>
        {msg ? <Body muted>{msg}</Body> : null}
        <Btn label={s.t.writeTheory} onPress={publish} />
      </Card>
      {s.theories.map((th) => (
        <Card key={th.id} onPress={() => s.go('theoryDetail', { id: th.id })}>
          <Body>{th.title}</Body>
          <Body muted>{th.author} · {th.votes} {s.t.vote}{th.spoiler ? ` · ${s.t.spoiler}` : ''}</Body>
        </Card>
      ))}
      {s.theories.length === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
    </Screen>
  );
}

export function TheoryDetailScreen() {
  const s = useStore();
  const th = s.theories.find((x) => x.id === s.nav.params.id);
  const [revealed, setRevealed] = useState(false);
  if (!th) return <Screen title={s.t.theories}><Card><Body muted>{s.t.empty}</Body></Card></Screen>;
  const vote = () => s.update({ theories: s.theories.map((x) => x.id === th.id ? { ...x, votes: x.votes + 1 } : x) });
  return (
    <Screen title={th.title}>
      <Body muted>{th.author} · {th.votes} {s.t.vote}</Body>
      {th.spoiler && !revealed ? (
        <Card>
          <Body muted>{s.t.spoiler}</Body>
          <Btn label={s.lang === 'ar' ? 'إظهار النظرية' : 'Reveal theory'} tone="ghost" onPress={() => setRevealed(true)} />
        </Card>
      ) : <Card><Body>{th.body}</Body></Card>}
      <Btn label={`${s.t.vote} +1`} onPress={vote} />
      <Btn label={s.t.comments} tone="ghost" onPress={() => s.go('comments', { id: th.id })} />
      <Btn label={s.t.report} tone="ghost" onPress={() => s.go('report', { target: th.id })} />
    </Screen>
  );
}

export function CommentsScreen() {
  const s = useStore();
  const theoryId = s.nav.params.id ?? '';
  const [text, setText] = useState('');
  const list = s.comments.filter((c) => c.theoryId === theoryId);
  return (
    <Screen title={s.t.comments}>
      {list.map((c) => <Card key={c.id}><Body>{c.body}</Body><Body muted>{c.author}</Body></Card>)}
      {list.length === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
      <Field label={s.t.comments} value={text} onChangeText={setText} placeholder={s.t.addComment} multiline />
      <Btn label={s.t.send} onPress={() => {
        if (!text.trim()) return;
        s.update({ comments: [...s.comments, { id: `c-${Date.now()}`, theoryId, author: s.username || 'investigator', body: text.trim(), createdAt: Date.now() }] });
        setText('');
      }} />
    </Screen>
  );
}

export function TeamsScreen() {
  const s = useStore();
  return (
    <Screen title={s.t.teams}>
      {s.teams.map((team) => (
        <Card key={team.id} onPress={() => s.go('teamDetail', { id: team.id })}>
          <Body>{team.name}</Body>
          <Body muted>{team.description}</Body>
          <Chip label={`${team.members.length} ${s.t.members}`} tone="gold" />
          <Chip label={`${team.points} ${s.t.points}`} />
        </Card>
      ))}
      <Btn label={s.t.createTeam} onPress={() => s.go('createTeam')} />
    </Screen>
  );
}

export function CreateTeamScreen() {
  const s = useStore();
  const [name, setName] = useState(''); const [desc, setDesc] = useState(''); const [msg, setMsg] = useState('');
  return (
    <Screen title={s.t.createTeam}>
      <Field label={s.t.teams} value={name} onChangeText={setName} />
      <Field label={s.t.bio} value={desc} onChangeText={setDesc} multiline />
      {msg ? <Body muted>{msg}</Body> : null}
      <Btn label={s.t.createTeam} onPress={() => {
        if (name.trim().length < 3) { setMsg(s.lang === 'ar' ? 'الاسم 3 أحرف على الأقل.' : 'Name needs 3+ characters.'); return; }
        const id = `team-${Date.now()}`;
        const me = s.username || 'investigator';
        s.update({ teams: [{ id, name: name.trim(), description: desc.trim(), members: [me], points: 0, leader: me }, ...s.teams],
          joinedTeams: [...s.joinedTeams, id] });
        s.go('teamDetail', { id });
      }} />
    </Screen>
  );
}

export function TeamDetailScreen() {
  const s = useStore();
  const team = s.teams.find((x) => x.id === s.nav.params.id);
  if (!team) return <Screen title={s.t.teams}><Card><Body muted>{s.t.empty}</Body></Card></Screen>;
  const joined = s.joinedTeams.includes(team.id);
  const me = s.username || 'investigator';
  return (
    <Screen title={team.name}>
      <Body>{team.description}</Body>
      <Body muted>{s.lang === 'ar' ? 'القائد' : 'Leader'}: {team.leader} · {team.members.length} {s.t.members} · {team.points} {s.t.points}</Body>
      {team.members.map((m) => <Card key={m}><Body>{m}</Body></Card>)}
      {!joined ? (
        <Btn label={s.t.join} onPress={() => s.update({
          joinedTeams: [...s.joinedTeams, team.id],
          teams: s.teams.map((x) => x.id === team.id ? { ...x, members: [...x.members, me] } : x),
        })} />
      ) : <Btn label={s.t.teamChat} onPress={() => s.go('teamChat', { id: team.id })} />}
      <Btn label={s.t.board} tone="ghost" onPress={() => s.go('board')} />
      <Btn label={s.t.report} tone="ghost" onPress={() => s.go('report', { target: team.id })} />
    </Screen>
  );
}

export function TeamChatScreen() {
  const s = useStore();
  const teamId = s.nav.params.id ?? '';
  const [text, setText] = useState('');
  const list = s.teamMessages[teamId] ?? [];
  return (
    <Screen title={s.t.teamChat}>
      {list.map((m, i) => <Card key={i}><Body>{m.body}</Body><Body muted>{m.author}</Body></Card>)}
      {list.length === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
      <Field label={s.t.teamChat} value={text} onChangeText={setText} placeholder={s.t.messagePlaceholder} />
      <Btn label={s.t.send} onPress={() => {
        if (!text.trim()) return;
        s.update({ teamMessages: { ...s.teamMessages, [teamId]: [...list, { author: s.username || 'investigator', body: text.trim(), at: Date.now() }] } });
        setText('');
      }} />
    </Screen>
  );
}

export function DirectMessagesScreen() {
  const s = useStore();
  const [text, setText] = useState('');
  return (
    <Screen title={s.t.directMessages}>
      <Body muted>{s.t.serverNeeded}</Body>
      {s.directMessages.map((m, i) => <Card key={i}><Body>{m.body}</Body><Body muted>{m.author}</Body></Card>)}
      <Field label={s.t.directMessages} value={text} onChangeText={setText} placeholder={s.t.messagePlaceholder} />
      <Btn label={s.t.send} onPress={() => {
        if (!text.trim()) return;
        s.update({ directMessages: [...s.directMessages, { author: s.username || 'investigator', body: text.trim(), at: Date.now() }] });
        setText('');
      }} />
    </Screen>
  );
}
