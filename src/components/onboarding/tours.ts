import type { UserRole } from '@/lib/api-types';

export interface TourStep {
  /** `data-tour` value of the element to highlight; none for a centred card. */
  target?: string;
  title: string;
  body: string;
  roles?: UserRole[];
}

export interface Tour {
  id: string;
  steps: TourStep[];
}

/** The general tour, shown the first time someone opens the web app. */
export const APP_TOUR: Tour = {
  id: 'app',
  steps: [
    {
      title: 'Bun venit în Deconto! 👋',
      body:
        'Îți arătăm în câțiva pași cum funcționează platforma. Angajații înregistrează deplasările și bonurile din aplicația mobilă, iar aici tu le verifici, le aprobi și generezi documentele pentru contabilitate.',
    },
    {
      target: 'company-switcher',
      title: 'Compania activă',
      body: 'Dacă lucrezi pentru mai multe firme, de aici schimbi compania. Tot ce vezi în aplicație ține de compania selectată.',
    },
    {
      target: 'nav-dashboard',
      title: 'Dashboard',
      body: 'Imaginea de ansamblu: cheltuielile lunii, deconturile care așteaptă aprobare și evoluția costurilor.',
    },
    {
      target: 'nav-deconturi',
      title: 'Deconturi',
      body: 'Fiecare deplasare a unui angajat, cu traseul, kilometrii și cheltuielile ei. Le deschizi, le aprobi sau le respingi și generezi ordinul de deplasare. Bulina albastră arată câte așteaptă aprobarea ta.',
    },
    {
      target: 'nav-cheltuieli',
      title: 'Cheltuieli',
      body: 'Toate bonurile și facturile încărcate: combustibil, cazare, masă, diurnă. Le poți filtra, corecta și exporta.',
    },
    {
      target: 'nav-rapoarte',
      title: 'Rapoarte',
      body: 'Documentele generate: ordine de deplasare, foi de parcurs, rapoarte lunare și bonuri de consum. Cu „Generează luna” creezi dintr-un clic toate actele unei luni și le descarci ca ZIP.',
    },
    {
      target: 'nav-flota',
      title: 'Flotă',
      body: 'Mașinile companiei: consum normat, kilometraj și documente cu dată de expirare (ITP, RCA, rovinietă), pentru care primești notificări.',
      roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
    },
    {
      target: 'nav-utilaje',
      title: 'Utilaje',
      body: 'Utilajele de lucru și bonurile de consum de combustibil împărțite pe ore lucrate.',
      roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
    },
    {
      target: 'nav-echipa',
      title: 'Echipă',
      body: 'Inviți angajații, managerii și contabilul și le stabilești rolul. Angajații primesc acces în aplicația mobilă.',
      roles: ['ADMIN', 'MANAGER'],
    },
    {
      target: 'nav-billing',
      title: 'Abonament',
      body: 'Planul companiei, câte mașini și câți utilizatori folosești și plata abonamentului.',
      roles: ['ADMIN'],
    },
    {
      target: 'nav-setari',
      title: 'Setări',
      body: 'Datele companiei și ale contului tău, care apar și pe documentele generate.',
    },
    {
      target: 'page-help',
      title: 'Ghidul fiecărei pagini',
      body: 'Prima dată când intri pe o pagină, îți arătăm ce poți face acolo. Dacă vrei să-l revezi, apasă oricând pe acest buton.',
    },
    {
      target: 'notifications',
      title: 'Notificări',
      body: 'Aici afli când un angajat trimite un decont sau când expiră un document al flotei.',
    },
    {
      target: 'user-menu',
      title: 'Contul tău',
      body: 'Din acest meniu îți gestionezi contul și poți relua oricând acest tur, din „Tutorial aplicație”.',
    },
    {
      title: 'Totul e pregătit! 🚀',
      body: 'Primul pas recomandat: adaugă mașinile în Flotă și invită-ți echipa din Echipă. Apoi deconturile încep să apară pe măsură ce angajații le trimit.',
    },
  ],
};

interface PageTour extends Tour {
  match: (pathname: string) => boolean;
}

const exact = (path: string) => (pathname: string) => pathname === path;

/** One guide per page, shown the first time the user opens that page. */
export const PAGE_TOURS: PageTour[] = [
  {
    id: 'page:dashboard',
    match: exact('/dashboard'),
    steps: [
      {
        target: 'dash-kpis',
        title: 'Indicatorii lunii',
        body: 'Deconturile care așteaptă aprobare, totalul cheltuielilor din luna curentă și documentele flotei care expiră curând. Ce e roșu cere atenția ta.',
      },
      {
        target: 'dash-costs',
        title: 'Evoluția costurilor',
        body: 'Cum au evoluat costurile și deconturile de-a lungul lunii, ca să observi repede creșterile neobișnuite.',
      },
      {
        target: 'dash-expiring',
        title: 'Documente care expiră',
        body: 'ITP, RCA, rovinietă și alte acte care expiră în următoarele 30 de zile. Le reînnoiești din pagina mașinii, în Flotă.',
      },
      {
        target: 'dash-recent',
        title: 'Deconturi recente',
        body: 'Ultimele deconturi ale echipei. Deschide-le ca să le verifici și să le aprobi.',
      },
    ],
  },
  {
    id: 'page:deconturi',
    match: exact('/deconturi'),
    steps: [
      {
        target: 'trips-new',
        title: 'Decont nou',
        body: 'Creezi o deplasare pentru un angajat: plecarea, destinația, perioada și mașina. De obicei angajații le creează singuri din aplicația mobilă.',
      },
      {
        target: 'trips-filters',
        title: 'Caută și filtrează',
        body: 'Găsești un decont după destinație sau le filtrezi după status, de exemplu doar cele trimise spre aprobare.',
      },
      {
        target: 'trips-table',
        title: 'Lista deconturilor',
        body: 'Apasă pe un decont ca să vezi traseul, kilometrii și cheltuielile, apoi să-l aprobi sau să-l respingi.',
      },
    ],
  },
  {
    id: 'page:decont',
    match: (p) => /^\/deconturi\/[^/]+$/.test(p),
    steps: [
      {
        target: 'trip-actions',
        title: 'Pașii decontului',
        body: 'De aici închizi delegația, o trimiți spre aprobare, o aprobi sau o respingi și generezi în PDF ordinul de deplasare și foaia de parcurs.',
      },
      {
        target: 'trip-info',
        title: 'Detaliile deplasării',
        body: 'Perioada, kilometrii parcurși, bugetul și totalul cheltuielilor. Dacă bugetul e depășit, apare un avertisment.',
      },
      {
        target: 'trip-totals',
        title: 'Totaluri pe categorii',
        body: 'Cât s-a cheltuit pe combustibil, cazare, masă sau diurnă în această deplasare.',
      },
      {
        target: 'trip-expenses',
        title: 'Cheltuielile decontului',
        body: 'Bonurile și facturile deplasării. Verifică poza bonului și completează numărul documentului, ca să apară corect pe ordinul de deplasare.',
      },
    ],
  },
  {
    id: 'page:cheltuieli',
    match: exact('/cheltuieli'),
    steps: [
      {
        target: 'expenses-add',
        title: 'Adaugă o cheltuială',
        body: 'Înregistrezi manual un bon sau o factură. Angajații le pot fotografia direct din aplicația mobilă.',
      },
      {
        target: 'expenses-filters',
        title: 'Filtre',
        body: 'Filtrezi cheltuielile după comerciant, categorie, perioadă sau angajat.',
      },
      {
        target: 'expenses-export',
        title: 'Export',
        body: 'Descarci cheltuielile filtrate în CSV sau Excel, pentru contabilitate.',
      },
      {
        target: 'expenses-table',
        title: 'Registrul cheltuielilor',
        body: 'Toate cheltuielile, cu poza bonului. Apasă pe poză ca s-o mărești; fiecare cheltuială se poate edita sau șterge.',
      },
    ],
  },
  {
    id: 'page:rapoarte',
    match: exact('/rapoarte'),
    steps: [
      {
        target: 'reports-generate-month',
        title: 'Generează luna',
        body: 'Pasul principal la final de lună: creezi dintr-un clic raportul de cheltuieli, foile de parcurs, ordinele de deplasare și bonurile de consum. Ce există deja nu se dublează.',
      },
      {
        target: 'reports-actions',
        title: 'Documente individuale',
        body: 'Poți genera și separat o foaie de parcurs lunară pentru o mașină sau un raport lunar, ori reatribui șoferul pe foile unei luni.',
      },
      {
        target: 'reports-filters',
        title: 'Filtrează documentele',
        body: 'Alege luna și tipul de document ca să vezi doar ce te interesează.',
      },
      {
        target: 'reports-zip',
        title: 'Descarcă ZIP',
        body: 'După ce ai ales luna, descarci toate documentele ei într-o singură arhivă, gata de trimis la contabilitate.',
      },
      {
        target: 'reports-table',
        title: 'Documentele generate',
        body: '„Vezi” deschide documentul în browser, „PDF” îl descarcă, iar „Trimite” îl trimite pe e-mail, de exemplu contabilului.',
      },
    ],
  },
  {
    id: 'page:flota',
    match: exact('/flota'),
    steps: [
      {
        target: 'fleet-add',
        title: 'Adaugă un vehicul',
        body: 'Adaugi o mașină cu numărul de înmatriculare, consumul normat și șoferul responsabil. Consumul se folosește la foile de parcurs.',
      },
      {
        target: 'fleet-summary',
        title: 'Situația flotei',
        body: 'Câte mașini ai și câte au documente expirate sau care expiră curând.',
      },
      {
        target: 'fleet-cards',
        title: 'Mașinile',
        body: 'Apasă pe o mașină ca să-i adaugi documentele (ITP, RCA, rovinietă), să setezi remindere și să vezi costurile.',
      },
    ],
  },
  {
    id: 'page:masina',
    match: (p) => /^\/flota\/[^/]+$/.test(p),
    steps: [
      {
        target: 'car-info',
        title: 'Datele vehiculului',
        body: 'Marca, anul, kilometrajul și consumul. Le modifici din „Editează vehicul”.',
      },
      {
        target: 'car-gps',
        title: 'Poziția GPS',
        body: 'Ultima poziție cunoscută a mașinii, dacă are un sistem GPS conectat.',
      },
      {
        target: 'car-tabs',
        title: 'Documente, remindere și costuri',
        body: 'Încarcă documentele cu data expirării ca să fii anunțat înainte să expire, setează remindere pentru revizii și urmărește costurile mașinii.',
      },
    ],
  },
  {
    id: 'page:utilaje',
    match: exact('/utilaje'),
    steps: [
      {
        target: 'utilaje-add',
        title: 'Adaugă un utilaj',
        body: 'Adaugi un utilaj (excavator, generator, compactor…) cu consumul normat pe oră.',
      },
      {
        target: 'utilaje-tabs',
        title: 'Utilaje și bonuri de consum',
        body: 'În „Bonuri de consum” împarți combustibilul alimentat pe utilaje, după orele lucrate, și generezi bonul de consum în PDF.',
      },
      {
        target: 'utilaje-search',
        title: 'Caută',
        body: 'Găsești repede un utilaj după denumire sau număr de inventar.',
      },
    ],
  },
  {
    id: 'page:echipa',
    match: exact('/echipa'),
    steps: [
      {
        target: 'team-invite',
        title: 'Invită un membru',
        body: 'Trimiți o invitație pe e-mail și alegi rolul: angajat (folosește aplicația mobilă), manager, contabil sau administrator.',
      },
      {
        target: 'team-table',
        title: 'Membrii echipei',
        body: 'Vezi cine are acces și cu ce rol. Completează funcția și actul de identitate ale fiecărui angajat: apar pe ordinul de deplasare.',
      },
    ],
  },
  {
    id: 'page:abonament',
    match: exact('/billing'),
    steps: [
      {
        target: 'billing-current',
        title: 'Planul tău',
        body: 'Planul activ și cât din limită folosești: mașini și utilaje, respectiv utilizatori.',
      },
      {
        target: 'billing-interval',
        title: 'Lunar sau anual',
        body: 'Cu plata anuală primești 2 luni gratuite.',
      },
      {
        target: 'billing-plans',
        title: 'Alege un plan',
        body: 'Alegi planul potrivit și plătești securizat prin Stripe. Cardul și facturile le gestionezi din „Gestionează plata”.',
      },
    ],
  },
  {
    id: 'page:setari',
    match: exact('/setari'),
    steps: [
      {
        target: 'settings-profile',
        title: 'Profilul tău',
        body: 'Numele, funcția și actul de identitate, care apar pe documentele generate.',
      },
      {
        target: 'settings-company',
        title: 'Datele companiei',
        body: 'Denumirea, CIF-ul și e-mailul contabilului, folosite pe rapoarte și la trimiterea documentelor.',
      },
      {
        target: 'settings-categories',
        title: 'Categorii de cheltuieli',
        body: 'Adaugi categorii proprii pe lângă cele standard.',
      },
      {
        target: 'settings-ai',
        title: 'AI pentru bonuri',
        body: 'Configurezi citirea automată a bonurilor din poze, ca angajații să nu mai completeze datele de mână.',
      },
    ],
  },
];

export function pageTourFor(pathname: string | null): Tour | null {
  if (!pathname) return null;
  return PAGE_TOURS.find((t) => t.match(pathname)) ?? null;
}
