

/* ==========================================
   AGE GATE
   //find a way to filter content based on age...now that I think about it...do i even want to go through that effort O_O
  //UPON ENTERING WEBSITE THERE NEEDS TO BE A BLOCK THAT ASKS FOR AGE, LIKE FOR DRUGS AND PORN
   ========================================== */
const AGE_KEY = 'ageTier'; // 'full' | 'limited' | 'blocked'
const LOCKED = { backdrop: 'static', keyboard: false }; // can't click/Esc the modal away

function loadTier() {
  try { return localStorage.getItem(AGE_KEY); } catch { return null; }
}

function saveTier(tier) {
  try { localStorage.setItem(AGE_KEY, tier); } catch { /* private mode: gate just shows again */ }
}

function showModal(id, options) {
  const el = document.getElementById(id);
  if (!el) return;
  bootstrap.Modal.getOrCreateInstance(el, options).show();
}

function hideModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  bootstrap.Modal.getInstance(el)?.hide();
}

function initAgeGate() {
  const tier = loadTier();
  if (!tier) {
    showModal('verifyAge', LOCKED);
    return;
  }
  applyTier(tier, false);
}

// Sets <body data-access="..."> so CSS can do the content filtering:
//   body[data-access="limited"] .mature { display: none; }
function applyTier(tier, justVerified) {
  document.body.dataset.access = tier;

  if (tier === 'blocked') {
    showModal('restrictedAccess', LOCKED); // every visit, so a reload can't dodge it
  } else if (tier === 'limited' && justVerified) {
    showModal('limitedAccess'); // only announce it right after they enter their age
  }
}

// reminder to hook up with onsubmit="getAge(event)" or onclick="getAge()"
function getAge(event) {
  if (event) event.preventDefault(); // preventDefault only works with an event, and only matters for forms

  const age = parseInt(document.getElementById('age').value, 10);
  if (Number.isNaN(age) || age < 1 || age > 120) {
    console.log("that's not an age, try again");
    return;
  }

  let tier;
  if (age >= 18) {
    tier = 'full';
    console.log("yayy, you can access this website, thanks for not lying about your age");
  } else if (age >= 13) {
    tier = 'limited';
    console.log("yayy, you can enter this website BUT you're a minor so your access will be limited");
  } else {
    tier = 'blocked';
    console.log("sorry, you can't enter this website, lie about your age next time");
  }

  saveTier(tier);

  // wait for the first modal to finish closing before opening the next one
  const gate = document.getElementById('verifyAge');
  if (gate) {
    gate.addEventListener('hidden.bs.modal', () => applyTier(tier, true), { once: true });
    hideModal('verifyAge');
  } else {
    applyTier(tier, true);
  }
}

/* ==========================================
   SEARCH
   ========================================== */
function search_sections() {
  const list = document.getElementById('list');
  const searchbar = document.getElementById('searchbar');
  if (!list || !searchbar) return;

  const query = searchbar.value.trim().toLowerCase();
  let anyVisible = false;

  for (const item of list.getElementsByClassName('films')) {
    const match = query !== '' && item.textContent.toLowerCase().includes(query);
    item.style.display = match ? 'block' : 'none';
    if (match) anyVisible = true;
  }

  list.style.display = anyVisible ? 'block' : 'none';
}

// SWAPPING OUT JQUERY BECAUSE THAT'S A BITCH
// function showNav() {
//   var div = $('#dropdown-menu');
//   console.log("Navbar toggled, splash background animated.");
//   var navBar = $('#dropdown-nav');  
//   div.animate({ paddingTop: '30em',opacity: 1}, 'slow'); //use camelCase for JS properties
//   div.show();
//   // navBar.show();
//   console.log('nav content shown');
// }

// $('#navbar-toggler').on("click", function() {
//   showNav();
// });

// $('#navbar-close').on("click", function() {
//   var div = $('#dropdown-menu');
//   var navBar = $('#dropdown-nav');
//   navBar.hide();
//   div.animate({ paddingTop: '0em',opacity: 1}, 'slow');;
//   console.log("Navbar closed, splash background animated.");
// });

// $('#reviewContinueBtn').on("click", function() {
//   var review = $('#reviewContinued');
//   var button = $('#reviewContinueBtn');
//   button.hide();
//   review.show();
//   console.log("Review continued, more text displayed.");
// });

/* ==========================================
   DYNAMIC NAVIGATION PIPELINE LOADER
   ========================================== */
async function loadNavbar() {
  const navAnchor = document.getElementById('global-nav-anchor');
  if (!navAnchor) return;

  try {
    // leading slash = relative to the site root. If you deploy to a subfolder
    // (like a GitHub Pages project site) this path needs to change.
    const response = await fetch('/components/navbar.html');
    if (!response.ok) throw new Error("YOU'RE LOST - Navigation structural fetch failed.");
    navAnchor.innerHTML = await response.text();
    bindNavigationControllers(); // only after the markup exists
  } catch (err) {
    console.error('Component Loader Error: ', err);
  }
}

function bindNavigationControllers() {
  const togglerBtn = document.getElementById('navbar-toggler');
  const closeBtn = document.getElementById('navbar-close');
  const dropdownMenu = document.getElementById('dropdown-menu');
  // Only attach listener if toggler and menu exist on current
  if (!dropdownMenu) return;

  if (togglerBtn) {
    togglerBtn.addEventListener('click', () => {
      dropdownMenu.classList.add('is-open');
      console.log('Navbar toggled, splash background animated.');
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      dropdownMenu.classList.remove('is-open');
      console.log('Navbar closed, splash background animated.');
    });
  }
}

/* ==========================================
   "READ MORE" REVIEW TOGGLE
   ========================================== */
function initReviewToggle() {
  const reviewBtn = document.getElementById('review-extended-btn');
  const reviewContent = document.getElementById('review-extended');
  if (!reviewBtn || !reviewContent) return; // only on pages that have it

  reviewBtn.addEventListener('click', () => {
    reviewBtn.style.display = 'none';
    reviewContent.style.display = 'block';
    console.log('WAIT, THERE\'S MORE!?');
  });
}

// <div id='put every id for every movie here so i can grab it in js and wont have to make individual pages for every movie, just click the movie and it will trigger the corresponding things info and review'></div> , you're still going to have to do the api thing like 100 times tho unless you find an api thing that lets you access every movie at once and then filter it based on what movie was clicked. 
/* ==========================================
   MOVIES ENGINE
   ========================================== */
const MOVIES_URL = '/data/movies.json'; // local JSON file with movie data so no API key ships to the browser o7

class Movie {
  constructor(title, genre, image, desc) {
    this.title = title;
    this.genre = genre;
    this.image = image;
    this.desc = desc;
  }
}

let moviesPromise = null;

// fetch the JSON once and share it with every getMovie() call >:D
function getMovies() {
  moviesPromise ??= fetch(MOVIES_URL).then(response => {
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return response.json();
  });
  return moviesPromise;
}

async function getMovie(imdbId) {
  const movies = await getMovies();
  const m = movies[imdbId];
  if (!m) throw new Error(`${imdbId} isn't in movies.json, re-run the fetch script`);
  return new Movie(m.title, m.genre, m.image, m.desc);
}

// Maps a Movie onto the page. MAKE SURE THE PREFIX MATCHES THE HTML ids:
// ${prefix}Title, ${prefix}Desc (or ${prefix}Info), ${prefix}Genre, ${prefix}Poster
function renderMovie(movie, prefix) {
  // textContent instead of innerHTML so API text can never inject markup o7
  const setText = (suffix, value) => {
    const el = document.getElementById(`${prefix}${suffix}`);
    if (el) el.textContent = value;
  };

  setText('Title', movie.title);
  setText('Desc', movie.desc);
  setText('Info', movie.desc); // old id name, covers both
  setText('Genre', movie.genre);

  const poster = document.getElementById(`${prefix}Poster`);
  if (poster) {
    poster.src = movie.image;
    poster.alt = `${movie.title} poster`;
  }
}

// review mechanics: slowburn om a scale of micheal bay to a24

/* ==========================================
    MOVIE REGISTRY (courtasy of 2nd year Rem <3)
   ========================================== */
//  MAYBE DOUBLE TRIPPLE QUADRUPLE CHEACK THAT YOU ADDED THESE *IN ORDERER* IN THE fetch-movies.mjs script
const horrorWatchlist = [
  { id: 'tt28821371', prefix: 'mads' }, // MadS
  { id: 'tt34508974', prefix: 'sndn' }, // Silent Night, Deadly Night
  { id: 'tt2870612', prefix: 'aasb' }, // As Above, So Below
  { id: 'tt0124102', prefix: 'strangeland' }, //Strangeland (1998) 9.8/10 - Welcome to Xibalba "what was god thinking when he made Carlton" TW: SA, Torture, Mutilation, Body Horror (kinda), Gore. If you're a true crime fan, Think David Parker Ray (Toybox Killer) if he was alternative, with a fetish for body modification. Spoiler: Most satisfying ending in the history of film and you might wanna make a new playlist to add every song in this film becuase the musiccccccc AND THEY PUT THE NAMES OF ALL THE SONGS SO STICK AROUND A LITTLE BIT FOR THE CREDIS. Lowkey a cult classic i don't know why more people dont talk about it o7
  //"...Don't be afrid to die. Death is the standard by which the reality and depth of all things can be judged" "Pain is a uniquly personal expirience"
  { id: 'tt1703199', prefix: 'graveEncounters' }, //Grave Encounters
  { id: 'tt37287335', prefix: 'obsession' }, //Obsession
  { id: 'tt8772262', prefix: 'midsommar' }, //Midsommar
  { id: 'tt9731534', prefix: 'theNightHouse' }, //The Night House (tbw - to be watched)
  { id: 'tt9764362', prefix: 'theMenu' }, //The Menu TBW
  { id: 'tt4267026', prefix: 'hellHouseLLC' }, //Hell House LLC
  { id: 'tt1029234', prefix: 'martyrs' }, //Martyrs (Reviewd)
  { id: 'tt4003440', prefix: 'theHouseThatJackBuilt' }, //The House That Jack Built (it's giving HH Holmes but i haven't seen it yet)
  { id: 'tt6081670', prefix: 'possum' }, //Possum (unsettleing)
  { id: 'tt0145681', prefix: 'theBoneCollector' },
  { id: 'tt0251736', prefix: 'houseOf1000Corpses' }, //Reminiicent of Willy Pickton? Nasty farm? bunhca bodies?
  { id: 'tt0397065', prefix: 'houseOfWax' },
  { id: 'tt0373883', prefix: 'holloween' }, //Holloween 2007
  { id: 'tt0245674', prefix: 'thirteenGhosts' }, //Thirteen Ghosts
  { id: 'tt0093177', prefix: 'hellraiser' }, //Hellraiser 1987
  { id: 'tt28443655', prefix: 'deathOfAUnicorm' }, //how this movie flew under my radar for so long is beyond me, Jenna Ortega on Disney channel was part of my lesbian awakening in primary school....let's find out if the universe was saving me or gatekeeping a gem
  { id: 'tt26470109', prefix: 'oddity' }, //9.7
  { id: 'tt1148204', prefix: 'orphan' }, //8.7 pissed me off like 89% of the time, lowkey giving Bring Her Back but with a more satisfying ending
  { id: 'tt35672862', prefix: 'hokum' }, //9.8 two words: Adam Scott. That's it. That's my whole review. OH AND FOLK WITCHCRAFT, so it's super fun time >:D
  { id: 'tt31170389', prefix: 'evilDeadBurn' }, // 5.6 Me watching this movie hoping that everyone just dies [insert grandma just chilling on the stair escalotor during all the chaos]. The storline makes sense but the plot doesn't, everyone is either incompitant, a pansey, an idiot or just an all round fucking terrible person. Literally only watch this movie if you want an excuse to wish death upon a whole family and not feel bad about it. I shit you not, 30 minutes in i would've been ok with everyone just spontaniously combusted simultainiously and that's the movie. 1 hour in there was 51 minutes left and i genuinly asked "what the fuck else could possibly happen in the next 51 minutes" (spoiler: nothing warrenting a whole 51 minutes). Outside of complaining tho, the movie has that problem that horror movies rated 18 has where the audience seems to be 'people who are afraid of blood and gore?'. There wasn't anything scary or even suspenseful or thrilling about it. It kindof game resident evil or any generic horror game on steam vibes. Horror movies rated 18 arent rated 18 becuse they're more horrifying or traumatising or disturbing, y'know something that a 17 year old would have vivid nightmares about (no matter how much i want that to be the case) 
  // // this movie uses that rating, not becuase it scarier, but becuase the amount of gore and the details of it force the movie to have that rating just as an industry standard. I often find that some of my favriot movies aren't rated 18 becuse they don't rely of blood and gore to sell the horror, they build story, actully set stakes and as much as we hate the characters we still care about the story. As someone who loves supernatual shit invloving incatations and curses this movie had SO MUCH potential, which is why i kept watching i think. It's horror movie rage bait that i could't help but watch as the fire engulfed my screen and my third glass of wine (since the start of the movie btw) ran empty. BUT TO IT'S CREDIT, THE ACTING, CONSTUME, EDITING, CINEMATOGRAPGY, MES EN SCEN WAS GENUINLY BREATHTAKING. I think the good thing i can take away fro it is that i was genuinly annoyed, not at the movie but at the charcters. I activly participated in the narrative and engaged with the material which is always a good thing to get from a movie which i think is what kept me watching. All in all, was this a good movie? I'll let you make your own verdict on that. Would it be the BEST FUCKING VIDEO GAME TRAILER OF ALL TIME? absoluty and i hope that's the case so i can feel better about wasting my Friday the 13th watching what could have been a 15 minute side quest to get a rare weapon in some horror game. P.S I think watching this under the influence of some substance of your choosing would make the expieirence more fun, enjoyable and funny :P
  { id: 'tt5792468', prefix: 'butterflyKisses' }, //11, the thing i love about found footage is that it feels real, we, in a sense, get to find that footage and act as the person seeing it for the first time. But as an audience we have the benefit of hindsight, knowing that this is a found footage film...but what if we asked someone to belive it? That's the part we don't see. The person who found the footage and doesn't say "cheak of this found footage" but "look at this footage I found". Imagine trying to get that footage made into something like Grave Encounters or The Tunnel, Hell House LLC, the thing we don't see in found footage is how much the person who found the footage has to go through. As an audience we can larp as the people who found the footage but ultimatly we're not and it's a good thing too cause, trying to actully convince people irl that this footage is real is...a tough ask. But i actully belive it. I belive that there are people in the world who are willing to go to hell to prove that hevean exists, I think this movie is a testiment to that.
  { id: 'tt0125198', prefix: 'Women’s Flesh: My Red Guts' },
  { id: 'tt0387564', prefix: 'Saw' }, //Most people are so ungrateful for being alive but not you, not anymore-- nota after this movie. This franchises's reputation preceeds it and all i have to say is that rep is deserved. I DONT GIVE A FUCK WHAT ROTTON FUCK ROTTON TOMATOES But in terms of an actual movie review, it's a great babystep into more gorey and semi-hard core horror. It's not jumpscare actully supposed to scare you horror but the kind that turns your heart into a vibrator cycling through the different levels of intensity. In my opinion it is one of the greatest horror movies to start with if you're just getting into the genre :P



  // ROMANCE MOVIES
  { id: 'tt7772580', prefix: 'thePerfection' },
  { id: 'tt31184028', prefix: 'together' },
  { id: 'tt9701942', prefix: 'fearStreet3' },
  { id: 'tt19705884', prefix: 'goodBoy' }, //Alternate title: We need to talk about Frank OR what would it take for you to mot come backcq44 
  { id: 'tt12358104', prefix: 'two' },
  { id: 'tt0242527', prefix: 'theHole' }, //The Hole 9.8/10 best romance movie of all time genuinly my favriote romance ever
  { id: 'tt17351924', prefix: 'saltburn' },

  { id: 'tt27802490', prefix: 'exhuma' },
  { id: 'tt1735485', prefix: 'theTunnel' },
  { id: 'tt2548396', prefix: 'theCloverfieldParadox' },
  { id: 'tt17526714', prefix: 'theSubstance' },
  { id: 'tt1457767', prefix: 'theConjouring' },
  { id: 'tt7784604', prefix: 'hereditary' },
  { id: 'tt2798920', prefix: 'annahilation' }, //it's not scary but fucking hell is it beautiful. If the entire horror genre was hourse that jack built, this would be the rose garden 
  { id: 'tt0435625', prefix: 'theDescent' },
  { id: 'tt1060277', prefix: 'cloverfield' },
  { id: 'tt26657236', prefix: 'backrooms' },
  { id: 'tt12749596', prefix: 'host' },
  { id: 'tt1038988', prefix: 'rec' },
  { id: 'tt2428170', prefix: 'creep' },
  { id: 'tt3567288', prefix: 'theVisit' },
  { id: 'tt0185937', prefix: 'theBlairWitchProject' },
  { id: 'tt1922777', prefix: 'sinister' },

  { id: 'tt1031280', prefix: 'splinter' }, //Splinter (2008) 8.9/10
  { id: 'tt0432348', prefix: 'sawII' }, //the cure for death is immortality..by creating a legacy..by living a life worth rembering, you become imortal" which is excatly why the saw franchise is still talked about today as a classic in horror. ok so beoynd the ost disorienting cinemotograohy i thnk i've ever fallen victim to, which in hindsight is kind of a fitting artistic choice, this was a pretty solid movie and as sequals go i think I like this one more than the first Saw...even though it's kinda like final destination in that i kinda feels like an anthology? but yeah 8.8/10
  { id: 'tt35538033', prefix: 'residentEvil2026' }, //
  //{id:'', prefix: 'victorianPsycho'}, //when i first saw this poster it immideiently gave Lizzie Bordon vibes and for all intensive purposes you could draw parallells between patrick bateman and Lizzie Bordon. I have no idea if i'm gpnna watch this tho
  { id: 'tt34890576', prefix: 'clayface' },
  //{id:'', prefix: 'badassBear'}, // this fully just gave me idea for a page f bear movies cociaine bear OH WHAT WAS THAT ONE WITH THE FUCKING HORRIBLE CGI CROCODILES OML

  { id: 'tt26581740', prefix: 'weapons' }, //FUCKING ATEEEEEEEEE ALTERNATE TITTLE: OLD WOMAN VS THE WORLD, 11/10
  { id: 'tt15791034', prefix: 'barbarian' },
  { id: 'tt4160708', prefix: "don'tBreathe" }, //I watched this movie the year it came out when i was 11, literally one of the first movie's i ever watched by myself and the first scaryu movie i've ver watched. 7.7/10 (added one point for the nostalgia)
  { id: 'tt0083907', prefix: 'theEvilDead' },
  { id: 'tt38984184', prefix: '418' }, //under section 11037 (nerdy ass danganmgronpa reference) scary movies that are just scary numbers,
  { id: 'tt34381258', prefix: 'heel' },
  { id: 'tt13345606', prefix: 'evilDeadRise' },

  // just copy paste this o7 {id:'', prefix: ''},
];

async function loadWatchlist() {
  // only fetch movies that actually have a spot on THIS page
  const onThisPage = horrorWatchlist.filter(({ prefix }) =>
    document.getElementById(`${prefix}Title`) || document.getElementById(`${prefix}Poster`)
  );
  if (onThisPage.length === 0) return;

  // allSettled: one movie failing doesn't stop the rest from loading
  const results = await Promise.allSettled(
    onThisPage.map(async ({ id, prefix }) => {
      const movie = await getMovie(id);
      renderMovie(movie, prefix);
      console.log(`Successfully loaded: ${movie.title}`);
    })
  );

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      console.error(`Failed to drag ${onThisPage[i].prefix} out of the grave:`, result.reason);
    }
  });
}

function createMovieCard(movie, { href = '', colClass = 'col-md-3' } = {}) {
  const col = document.createElement('div');
  col.className = colClass;

  const card = document.createElement('div');
  card.className = 'movie-item';

  const img = document.createElement('img');
  img.src = movie.image;
  img.alt = `${movie.title} Movie Poster`;

  const title = document.createElement('h3');
  title.textContent = movie.title;

  if (href) {
    const link = document.createElement('a');
    link.href = href;
    link.append(img, title);
    card.appendChild(link);
  } else {
    card.appendChild(card);

  }

  col.appendChild(card);
  return col;
}

async function renderMovieCollection(items, containerId, colClass = 'col-md-3') {
  const container = document.getElementById(containerId);
  if (!container || !Array.isArray(items) || items.length === 0) return;

  const results = await Promise.allSettled(
    items.map(async (item) => {
      const movie = await getMovie(item.id);
      return { movie, item };
    })
  );

  const fragment = document.createDocumentFragment();

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      const { movie, item } = result.value;
      fragment.appendChild(createMovieCard(movie, { href: item.href, colClass }));
    } else {
      console.error(`Failed to load movie "${items[index].id}":`, result.reason);
    }
  });

  container.replaceChildren(fragment);
}

document.addEventListener('DOMContentLoaded', () => {
  initAgeGate();
  loadNavbar();
  initReviewToggle();
  loadWatchlist();
  initDynamicReview();
  renderMovieCollection(editorsChoice, 'editors-choice-grid', 'col-md-3');
  loadMovieTemplate();
});

const editorsChoice = [
  { id: 'tt7772580', href: 'movies/ThePerfection.html' },
  { id: 'tt2870612', href: 'movies/AsAboveSoBelow.html' },
  { id: 'tt27802490', href: 'movies/Exhuma.html' },
  { id: 'tt1703199', href: 'movies/GraveEncounters.html' },
  { id: 'tt1735485', href: 'movies/TheTunnel.html' },
  { id: 'tt2548396', href: 'movies/TheCloverfieldParadox.html' },
  { id: 'tt4267026', href: 'movies/HellHouseLLC.html' },
  { id: 'tt17526714', href: 'movies/TheSubstance.html' },

  //  { id: 'tt', href: 'movies/.html' },
]

/* ==========================================
   REVIEWS DATA (keyed by IMDb ID)
   ========================================== */

   /* ==========================================
 DYNAMIC MOVIE REVIEWS DATA
 ========================================== */
const movieReviews = {
  tt37287335: { // Obsession (also matches prefix "obsession")
    warnings: ['Self Harm', 'Sexual Assault'],
    quote: '"THIS MOVIE IS B-A-N-A-N-A-S" — Hud Supremacist',
    score: '98% Spoilt',
    intro: [
      'First of all, Curry Barker absolutely cooked with Obsession, easily one of the most unsettling and brilliant films to hit screens this year.',
      'But underneath the horror, this film says everything about how comfortable men are with blatantly coercing women and capitalising on a situation while genuine consent is entirely impossible. (for the people thinking "not all men", congradulations for having an open mind, have a nice day o7)',
      'The genius of Obsession is that the supernatural curse is just a mirror for real-world gender dynamics. It perfectly captures how entitlement masquerades as romance. The "main character", Bear, doesn\'t want a human being; he wants compliance.',
      'Watching that play out— where a lack of autonomy is treated as a win, followed by a total refusal to take accountability when things shatter— makes it one of the most brilliant, uncomfortable relationship horrors in years.',
      'But then again, it’s just a movie right :P',
    ],
    extendedLabel: 'is it though?',
    extended: [
      'ok no. "it\'s just a movie" is a cope we tell ourselves so we can actually sleep at night once the horror binge is over. The best horror doesn\'t invent new monsters out of nowhere; it just takes a very real, very mundane societal rot and puts a supernatural lens over it so we\'re forced to stare it right in the face.',
      'Bear’s entire "timid, nice guy" routine is just a mask for total entitlement. The horror of the movie isn\'t just supernatural. It’s the fact that Bear is perfectly willing to treat a complete lack of genuine agency as "consent" as long as it gets him what he wants, only to immediately feign ignorance, refuse to take accountability and believe himself to be innocent and a victim ("I had no idea it would go this far!") when the house starts burning down.',
      'Men like Bear hide behind the excuse of "passive compliance" or "cluelessness" but we HAVE to acknowledge that the coercion wasn\'t some subtle, accidental misunderstanding. It was an active, aggressive choice disguised as a shrug. The subtext here is vicious.',
      'The Anatomy of the "Innocent Perpetrator" isn\'t just a terrifying layer of psychological horror in film, but immitates real life:',
      'The Intentional Blindspot: They aren\'t just lying to the world when they say "I didn\'t think it would turn out like this", they\'re actively gaslighting themselves. They construct a reality where their desires are so paramount that the destruction left in their wake is treated like an unavoidable natural disaster rather than a consequence of their actions.',
      'Weaponized Victimhood: The shift from perpetrator to victim is the ultimate defensive maneuver. By convincing themselves they\'re the ones suffering, they completely absolve themselves of the need to feel guilt, offer a genuine apology, or face accountability.',
      'Horror is at its absolute best when it acts as a trojan horse for social critique. Obsession gives people the thrill of a supernatural curse, but leaves them sitting with the deeply uncomfortable reality of everyday entitlement and the fragility of male accountability.',
    ],
  },
  tt0124102: {//'strangeland what was god thinking when he made Carlton"' 
    warnings: ['Sexual Assult', 'Torture', 'Mutilation', 'Bodu Horror', 'Gore'],
    quote: "...Don't be afrid to die. Death is the standard by which the reality and depth of all things can be judged...Pain is a uniquly personal expirience",
    score: '98% Spoilt',
    intro: [
      "If you're a true crime fan, Think David Parker Ray (Toybox Killer) if he was alternative, with a fetish for body modification. Spoiler: Most satisfying ending in the history of film and you might wanna make a new playlist to add every song in this film becuase the musiccccccc AND THEY PUT THE NAMES OF ALL THE SONGS SO STICK AROUND A LITTLE BIT FOR THE CREDIS. Lowkey a cult classic i don't know why more people dont talk about it o7"
    ]
}, //Strangeland (1998) 9.8/10 - Welcome to Xibalba " TW: SA, Torture, Mutilation, Body Horror (kinda), Gore. 
  //
};

function renderParagraphs(container, paragraphs) {
  if (!container) return;
  container.replaceChildren(
    ...paragraphs.map((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    })
  );
}

async function loadMovieTemplate() {
  const container = document.getElementById('review-container');
  if (!container) return; // only runs on movie.html

  const imdbId = new URLSearchParams(window.location.search).get('id');
  const titleEl = document.getElementById('movieTitle');

  if (!imdbId) {
    if (titleEl) titleEl.textContent = 'No movie selected.';
    return;
  }

  try {
    const movie = await getMovie(imdbId);
    renderMovie(movie, 'movie'); // fills #movieTitle, #movieDesc, #movieGenre, #moviePoster
    document.title = `${movie.title} — Spoilt Milk`;

    const review = movieReviews[imdbId];
    if (!review) return;

    const ratingEl = document.getElementById('movieRating');
    const warningsEl = document.getElementById('movieWarnings');
    if (ratingEl && review.rating) ratingEl.textContent = `Rating: ${review.rating}`;
    if (warningsEl && review.warnings) warningsEl.textContent = review.warnings;

    renderParagraphs(document.getElementById('review-intro'), review.intro || []);

    const extBtn = document.getElementById('review-extended-btn');
    const extBox = document.getElementById('review-extended');
    if (review.extended && review.extended.length > 0 && extBtn && extBox) {
      renderParagraphs(extBox, review.extended);
      extBtn.style.display = 'inline-block'; // reveals button for initReviewToggle()
    }
  } catch (err) {
    console.error('Failed to load review template:', err);
    if (titleEl) titleEl.textContent = 'Movie not found in the crypt.';
  }
}



// Allows linking via ?id=tt37287335 OR ?movie=obsession
function resolveMovieEntry(key) {
  if (!key) return null;

  if (movieReviews[key]) {
    const match = horrorWatchlist.find((item) => item.id === key);
    return { id: key, review: movieReviews[key], entry: match };
  }

  const byPrefix = horrorWatchlist.find((item) => item.prefix === key);
  if (byPrefix && movieReviews[byPrefix.id]) {
    return { id: byPrefix.id, review: movieReviews[byPrefix.id], entry: byPrefix };
  }



  return null;
}

function resolveMovieTarget(key) {
  if (!key) return null;

  const byId = horrorWatchlist.find((item) => item.id === key);
  if (byId) {
    return { id: byId.id, review: movieReviews[byId.id] || null };
  }

  const byPrefix = horrorWatchlist.find((item) => item.prefix === key);
  if (byPrefix && movieReviews[byPrefix.id]) {
    return { id: byPrefix.id, review: movieReviews[byPrefix.id], entry: byPrefix };
  }

  // Fallback if someone passes an IMDb ID not yet listed in horrorWatchlist
  if (/^tt\d+$/.test(key)) {
    return { id: key, review: movieReviews[key] || null };
  }

  return null;
}

function setParagraphs(el, paragraphs = []) {
  if (!el) return;
  el.replaceChildren(
    ...paragraphs.map((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    })
  );
}

function setTags(el, tags = []) {
  if (!el) return;
  el.replaceChildren(
    ...tags.map((tag) => {
      const p = document.createElement('p');
      p.className = 'tags';
      p.textContent = tag;
      return p;
    })
  );
}

async function initDynamicReview() {
  const pageEl = document.getElementById('movie-review-page');
  if (!pageEl) return;

  const params = new URLSearchParams(window.location.search);
  const rawKey = params.get('id') || params.get('movie');
  const resolved = resolveMovieEntry(rawKey);

  const titleEl = document.getElementById('movieTitle');
  if (!resolved) {
    if (titleEl) titleEl.textContent = 'Review not found.';
    return;
  }

  const { id, review } = resolved;

  try {
    const movie = await getMovie(id);
    renderMovie(movie, 'movie');
    document.title = `${movie.title} — Spoilt Milk`;
  } catch (err) {
    console.warn(`Movie metadata not in movies.json for ${id}, rendering review anyway:`, err);
    if (titleEl && rawKey) titleEl.textContent = rawKey;
  }

  // 2. If there is no review entry yet, still show the movie + an unreviewed note
  if (!review) {
    if (scoreEl) scoreEl.textContent = 'Unreviewed / Watchlist';
    if (quoteEl) quoteEl.textContent = '';
    if (warningsEl) warningsEl.replaceChildren();
    if (extBtn) extBtn.style.display = 'none';
    if (extBox) extBox.style.display = 'none';
    setParagraphs(introEl, [
      'No Spoilt Review written for this one yet—check back once it leaves the crypt.',
    ]);
    return;
  }

  setTags(document.getElementById('movieWarnings'), review.warnings);

  setTags(warningsEl, review.warnings);
  if (quoteEl) quoteEl.textContent = review.quote || '';
  if (scoreEl) scoreEl.textContent = review.score || '';
  setParagraphs(introEl, review.intro || []);

  if (extBtn && extBox && Array.isArray(review.extended) && review.extended.length > 0) {
    setParagraphs(extBox, review.extended);
    extBtn.textContent = review.extendedLabel || 'Read More';
    extBtn.style.display = 'inline-block';
  } else {
    if (extBtn) extBtn.style.display = 'none';
    if (extBox) extBox.style.display = 'none';
  }

  const quoteEl = document.getElementById('movieQuote');
  if (quoteEl) quoteEl.textContent = review.quote || '';

  const scoreEl = document.getElementById('movieScore');
  if (scoreEl) scoreEl.textContent = review.score || '';

  setParagraphs(document.getElementById('review-intro'), review.intro);

  const extBtn = document.getElementById('review-extended-btn');

  const extBox = document.getElementById('review-extended');
  if (extBtn && extBox && Array.isArray(review.extended) && review.extended.length > 0) {
    setParagraphs(extBox, review.extended);
    extBtn.textContent = review.extendedLabel || 'Read More';
    extBtn.style.display = 'inline-block';
  }


}