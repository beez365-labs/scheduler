import { applySeriesChange, Scheduler, type MessageMode, type SchedulerEvent } from '@beez365/scheduler-react';
import { Button } from '@mantle-ui/react/button';
import { Toast } from '@mantle-ui/react/toast';
import { useRef, useState, type ReactNode } from 'react';
import { LOOKS, useLook, type Look } from './looks';
import { sampleEvents } from './sample-events';

type Server = 'at once' | 'slow' | 'fails';

/** The demo is also an example: how an app keeps the events, saves them, and shows messages. */
export function App() {
  const [look, setLook] = useState<Look>(LOOKS[2]);
  const [events, setEvents] = useState<SchedulerEvent[]>(sampleEvents);
  const [duration, setDuration] = useState(30);
  const [firstDayOfWeek, setFirstDayOfWeek] = useState<0 | 1>(1);
  const [editable, setEditable] = useState(true);
  const [weekend, setWeekend] = useState<'open' | 'off'>('off');
  const [server, setServer] = useState<Server>('at once');
  const [messages, setMessages] = useState<MessageMode>('inline');
  const [heard, setHeard] = useState<string[]>([]);
  const toast = useRef<Toast>(null);
  const withMantle = 'mantle' in look;
  useLook(look);

  const hear = (text: string) => setHeard(last => [text, ...last].slice(0, 6));

  /** Pretends to be a server. The dialog waits for this promise, and shows the error when it fails. */
  async function save(): Promise<void> {
    if (server !== 'at once') {
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    if (server === 'fails') {
      throw new Error('The server can not be reached. Please try again.');
    }
  }

  return (
    <div className="demo">
      <header className="demo__header">
        <h1>Scheduler for React</h1>
        <p>{withMantle ? 'Next to Mantle UI, in the colours of its theme' : 'On its own, without a UI kit'}</p>
      </header>

      <div className="demo__layout">
        <details className="demo__controls" open={window.innerWidth > 900}>
          <summary>Demo controls</summary>
          <Choice label="Without a UI kit" value={look.id} options={LOOKS.filter(l => !('mantle' in l)).map(l => [l.id, l.label])}
            onChange={id => setLook(LOOKS.find(l => l.id === id)!)} />
          <Choice label="With a Mantle UI theme" value={look.id} options={LOOKS.filter(l => 'mantle' in l).map(l => [l.id, l.label])}
            onChange={id => setLook(LOOKS.find(l => l.id === id)!)} />
          <Choice label="When you save" value={server} onChange={setServer}
            options={[['at once', 'It is saved at once'], ['slow', 'The server is slow'], ['fails', 'The server fails']]} />
          <Choice label="Messages" value={messages} onChange={setMessages}
            options={[['inline', 'Above the toolbar'], ['toast', 'In the corner'], ['none', withMantle ? 'In a Mantle UI toast' : 'None']]} />
          <Choice label="Length of a new event" value={String(duration)} onChange={value => setDuration(Number(value))}
            options={[['15', '15 minutes'], ['30', '30 minutes'], ['60', '1 hour']]} />
          <Choice label="A week starts on" value={String(firstDayOfWeek)} onChange={value => setFirstDayOfWeek(value === '1' ? 1 : 0)}
            options={[['1', 'Monday'], ['0', 'Sunday']]} />
          <Choice label="Saturday and Sunday" value={weekend} onChange={setWeekend}
            options={[['off', 'Days off: the app refuses events'], ['open', 'Open for events']]} />
          <Choice label="People can" value={editable ? 'edit' : 'look'} onChange={value => setEditable(value === 'edit')}
            options={[['edit', 'Add, change and delete'], ['look', 'Only look and choose']]} />
          <div className="demo__buttons">
            <DemoButton mantle={withMantle} onClick={() => setEvents(last => [...last, ...sampleEvents()])}>Add sample events</DemoButton>
            <DemoButton mantle={withMantle} onClick={() => setEvents([])}>Remove all events</DemoButton>
          </div>
          <h2>What the app hears</h2>
          <ol className="demo__heard">{heard.map((text, i) => <li key={heard.length - i}>{text}</li>)}</ol>
        </details>

        <main className="demo__main">
          <Scheduler
            events={events}
            height="max(420px, calc(100dvh - 250px))"
            options={{ defaultEventDuration: duration, firstDayOfWeek }}
            editable={editable}
            messages={messages}
            onEventClick={event => hear(`onEventClick: ${event.title}`)}
            onDateSelect={({ start }) => hear(`onDateSelect: ${start.toLocaleString()}`)}
            onViewChange={view => hear(`onViewChange: ${view}`)}
            onDateChange={date => hear(`onDateChange: ${date.toLocaleDateString()}`)}
            onEventCreate={async event => {
              await save();
              setEvents(last => [...last, event]);
              hear(`onEventCreate: ${event.title}`);
            }}
            onEventUpdate={async event => {
              await save();
              setEvents(last => last.map(e => (e.id === event.id ? event : e)));
              hear(`onEventUpdate: ${event.title}`);
            }}
            onEventDrop={({ event, previous }) => hear(`onEventDrop: ${event.title}, before at ${previous.start.toLocaleString()}`)}
            onEventResize={({ event }) => hear(`onEventResize: ${event.title}`)}
            allowChange={(event, { start, end }) => {
              // A longer event may go over a weekend, but not start or end in it.
              const isOff = [start, end].some(date => date.getDay() % 6 === 0);
              return weekend === 'off' && isOff && !event.allDay ? 'This is a day off.' : true;
            }}
            onEventDelete={async id => {
              await save();
              setEvents(last => last.filter(e => e.id !== id));
              hear('onEventDelete');
            }}
            onSeriesChange={async change => {
              await save();
              setEvents(last => applySeriesChange(last, change));
              hear(`onSeriesChange: ${change.action} ${change.scope}`);
            }}
            onMessage={({ type, summary, detail }) => {
              if (messages === 'none' && withMantle) {
                toast.current?.show({ severity: type, summary, detail });
              }
            }}
          />
        </main>
      </div>
      {withMantle && <Toast ref={toast} />}
    </div>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | string; options: ReadonlyArray<readonly [T, string]>; onChange: (value: T) => void;
}) {
  return (
    <fieldset className="demo__choice">
      <legend>{label}</legend>
      {options.map(([id, text]) => (
        <label key={id}>
          <input type="radio" checked={id === value} onChange={() => onChange(id)} />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

function DemoButton({ mantle, onClick, children }: { mantle: boolean; onClick: () => void; children: ReactNode }) {
  return mantle
    ? <Button size="small" onClick={onClick}>{children}</Button>
    : <button type="button" className="demo__button" onClick={onClick}>{children}</button>;
}
