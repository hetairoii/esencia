import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, Icon, IdentityMark, Tag } from '../../components/ui';
import { useExperience } from '../../context/ExperienceContext';
import { PEOPLE } from '../../data/sampleProfiles';

export function MatchesPage() {
  const { visibleMatches, unreadCount, getMessages } = useExperience();
  const [search, setSearch] = useState('');
  const matches = useMemo(() => visibleMatches.map(m => ({ match: m, person: PEOPLE.find(p => p.id === m.personId) })).filter(({ person }) => person && person.alias.toLowerCase().includes(search.trim().toLowerCase())), [visibleMatches, search]);
  const unread = visibleMatches.reduce((total, m) => total + unreadCount(m.id), 0);
  return <div className="matches-page">
    <div className="page-heading flex justify-between items-center gap-[28px] mb-[44px]">
      <div>
        <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> INTERÉS MUTUO</span>
        <h1>Historias que <em>se encuentran.</em>
        </h1>
        <p>Un match no es el final de la búsqueda. Es el comienzo de una conversación.</p>
      </div>
      <div className="heading-aside heading-aside-pink min-w-[175px] grid gap-[5px] p-[22px_24px] rounded-[16px] bg-[color:#f7e5df] text-[color:#b46a58]">
        <Icon name="heart" size={19} />
        <strong>{visibleMatches.length} conexiones</strong>
        <span>{unread ? `${unread} mensaje(s) por leer` : 'Todas al día'}</span>
      </div>
    </div>
    <div className="matches-toolbar flex justify-between items-center gap-[20px] mb-[23px]">
      <div>
        <h2>Tus conexiones</h2>
        <p>Personas con las que el interés es mutuo.</p>
      </div>
      <div className="search-control flex items-center gap-[10px] bg-[color:white] p-[0_14px] rounded-[12px] min-w-[235px] text-[color:#a29297]">
        <Icon name="search" size={19} />
        <input aria-label="Buscar por nombre" placeholder="Buscar conexión…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>
    </div>{matches.length ? <div className="matches-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[17px]">{matches.map(({ match, person }) => {
      if (!person) return null; const latest = getMessages(match.id).slice(-1)[0]; const unreadMessages = unreadCount(match.id); return <Link to={`/chat/${match.id}`} key={match.id} className="match-card bg-[color:#fffdfb] rounded-[21px] overflow-hidden p-[25px] flex flex-col min-h-[370px]">
        <div className="match-card-top flex justify-between items-start">
          <IdentityMark person={person} />
          <span className="match-card-arrow h-[36px] w-[36px] grid place-items-center rounded-[11px] text-[color:#9a7582]">
            <Icon name="arrow-up-right" size={19} />
          </span>
        </div>
        <div className="match-card-badge text-[9px] text-[color:#b47c68] font-[850] tracking-[.1em] mt-[20px]">♥ HAY CONEXIÓN</div>
        <h3>{person.alias}<span>, {person.age}</span>
        </h3>
        <p className="match-meta text-[11px] text-[color:#968b92] m-0">{person.city} · {person.relationshipType}</p>
        <p className="match-card-quote text-[color:#574552] m-[17px_0]">“{person.tagline}”</p>
        <div className="tags-row match-interests flex flex-wrap gap-[8px] mb-[19px]">{person.interests.slice(0, 3).map(i =>
          <Tag key={i}>{i}</Tag>)}</div>
        <div className="match-card-bottom flex gap-[9px] justify-between items-center pt-[16px] mt-auto text-[color:#9c6970]">
          <span>
            <Icon name="message" size={17} />{latest ? latest.text : 'Empieza una conversación'}</span>{unreadMessages > 0 ? <strong className="unread-bubble bg-[color:#ed8966] text-[color:#2d1c24] rounded-[100px] h-[23px] min-w-[23px] grid place-items-center text-[10px]">{unreadMessages}</strong> : <Icon name="arrow-right" size={19} />}</div>
      </Link>;
    })}</div> : <EmptyState title="Todavía no encontramos esa conexión" description="Prueba con otra búsqueda, o vuelve a descubrir historias nuevas." action={<Link className="button button-accent rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--accent)] text-[color:#1f1516] shadow-[0_9px_23px_#ed775020]" to="/descubrir">Explorar perfiles <Icon name="arrow-right" size={18} />
    </Link>} />}
    <div className="matches-quote-banner bg-[color:#eee8f1] flex items-center gap-[20px] mt-[30px] rounded-[17px] p-[22px_28px]">
      <span>“</span>
      <p>«De todas las cosas que podrían gustarle de ti, que elija tus palabras.»</p>
      <Link to="/descubrir">Seguir descubriendo <Icon name="arrow-up-right" size={17} />
      </Link>
    </div>
  </div>;
}
