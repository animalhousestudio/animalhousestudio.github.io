const IMG = "../assets/images/";

const YOUTUBE_IDS = ["VXmHancpdUo", "TKJOrcGnQSo"];

const LANG = document.documentElement.lang === "en" || document.documentElement.lang === "fr"
    ? document.documentElement.lang
    : "it";

const UI = {
    it: {
        listen: "Ascolta",
        otherPlatforms: "Altre piattaforme",
        site: "Sito",
        words: ["alterato", "metafisico", "acustico", "allucinato", "molesto", "atmosferico", "improvviso", "elettroacustico", "viscerale", "rumoroso"]
    },
    en: {
        listen: "Listen",
        otherPlatforms: "Other platforms",
        site: "Site",
        words: ["altered", "metaphysical", "acoustic", "hallucinated", "troublesome", "atmospheric", "sudden", "electroacoustic", "visceral", "noisy"]
    },
    fr: {
        listen: "Écouter",
        otherPlatforms: "Autres plateformes",
        site: "Site",
        words: ["altéré", "métaphysique", "acoustique", "halluciné", "importun", "atmosphérique", "soudain", "électroacoustique", "viscéral", "bruyant"]
    }
};

const ui = UI[LANG];

// Verifica artista e uscita prima di aggiungere un ID Spotify.
const SPOTIFY_RELEASES = {
    "borstal": "track/3t9NqykgF8eS4DcXC8xXT6",
    "carlo-martinelli": "track/6LyrIwQ6GfTebbp0JI5y8h",
    "corasan": "track/6OMgqlyXKNn0GTrKijiRpr",
    "fuorirotta-e-sentinella": "track/7jiduvgksn4ny4CilJ5Kiu",
    "le-capre-a-sonagli": "track/0vHe0IfgFyfP3ChvVVcLhx",
    "lemon-lights": "track/36TqSlZ74KUGchWqPdsSNm",
    "marla": "track/2yXTtf9qScB404dzAOSDaN",
    "miriam-fornari": "track/76f0bjHhoHYCsfRxIKNREo",
    "no-lucifer": "track/3GsaPHCpFfuI7xvm2Dc9CJ",
    "qvinto": "track/31A9FxdGR4HlPxV8RVX5GJ",
    "rome-in-reverse": "track/2rnUqq4R4oTjZAZ1isWXV1",
    "vera-di-lecce": "track/0fCIitWe2mTCldYyLJppzw",
    "zeus-febo": "track/3MHKgsiSMShWZWTAFxiSbO",
};

const ROOMS = [
    {
        id: "osservatorio",
        name: "Osservatorio",
        desc: "Dall'osservatorio si guardano le stelle.",
        image: "osservatorio.jpg",
        artists: [
            {
                id: "corasan",
                name: "Corasan",
                img: "corasan.png",
                link: "https://www.instagram.com/corasanmusic/",
                bio: "Corasan è un producer, dj e polistrumentista. Ama dipingere musica, i videogiochi, le chitarre elettriche e i synth."
            },
            {
                id: "carlo-martinelli",
                name: "Carlo Martinelli",
                img: "marlo.jpeg",
                link: "https://www.instagram.com/carlomartinellis/",
                bio: "All’origine di questa deriva esistenziale, oltre che verbale, c’è ovviamente la perdita giovanile di quella che avrebbe potuto essere la lingua madre."
            },
            {
                id: "anthonio",
                name: "Anthonio",
                img: "anthonio.png",
                link: "https://www.instagram.com/_anthoni.o_/",
                bio: "La sua identità sonora è come quella di un pendolare che non scende a nessuna fermata... l’elettronica pura e la composizione elettro-acustica ne ossessionano la ricerca. Diffusione del suono e composizione in tempo reale sono le proprie îles flottantes."
            },
            {
                id: "vera-di-lecce",
                name: "Vera Di Lecce",
                img: "vera.jpg",
                link: "https://www.instagram.com/veradilecce/",
                bio: "Vera Di Lecce è musicista, cantante e performer originaria del Salento. Nella sua ricerca intreccia la tradizione salentina ai linguaggi contemporanei, esplorando la voce come strumento di liberazione e radicamento. La sua pratica attraversa il canto arcaico, la sperimentazione elettronica e la performance intesa come rito collettivo."
            },
            {
                id: "falco",
                name: "Falco",
                img: "falco.png",
                link: "https://www.instagram.com/giusfalco/",
                bio: "Suono da tanto. Adoro la musica e poco i backstage. La parte di palco con l'ombra e le luci basse è la mia preferita."
            }
        ]
    },
    {
        id: "salotto",
        name: "Salotto",
        desc: "Il luogo del ritrovo, dove si chiacchiera e si ascolta.",
        image: "salotto.jpg",
        artists: [
            {
                id: "cristof",
                name: "Cristõf",
                img: "cristof.png",
                link: "https://www.instagram.com/cristof_with_tilde_on_the_o/",
                bio: "Cristõf è il progetto di musica elettroacustica di Marina Cristofalo, musicista nota per il progetto dream pop / shoegaze Lilies on Mars. Cristõf spinge la propria ricerca verso un’esplorazione radicale del suono, trattandolo come materia viva e forza espressiva."
            },
            {
                id: "no-lucifer",
                name: "No Lucifer",
                img: "nolucifer.png",
                link: "https://www.instagram.com/noluciferband/",
                bio: "No Lucifer è una band alt-rock di Roma. Chitarre stratificate, voce diretta ma distante e ritmica essenziale. Il sound fonde l'alt-rock anni '90 con tinte post-punk cupe. Tra le influenze: Slint, Interpol, Catherine Wheel, Protomartyr."
            },
            {
                id: "le-capre-a-sonagli",
                name: "Le Capre a Sonagli",
                img: "capre.jpg",
                link: "https://www.instagram.com/lecapreasonagli/",
                bio: "Originaria di Bergamo, la band ha da sempre esplorato i territori stoner folk, senza rinunciare ad affondare le mani nella psichedelia, adottando ritmi tribali e tutto ciò che significa punk, tra groove ossessionati e derive rock schizofreniche. Attiva dal 2011, ha alle spalle una lunga carriera fatta di tour, dischi e riconoscimenti. Nel 2023 pubblica l'EP \"Funeral Rave Party\" che sancisce un nuovo percorso, coerente con il precedente, fatto di groove afrobeat di ispirazione techno e punk straniante. Il 31 gennaio 2025 esce \"Cream the Green Butter\", seguito il 28 marzo da \"Cadillac and Unicorn\" e il 29 agosto da \"Uroboro Express\": tre singoli inediti nati sotto il segno di Carosello 2084 MHz, la loro nuova narrazione in brani, schegge impazzite di un futuro distopico."
            },
            {
                id: "fisheye",
                name: "Fisheye",
                img: "fisheye.png",
                link: "https://www.instagram.com/andrea_fish_pesce/",
                bio: "Andrea Pesce, in arte Fisheye, è un artista eclettico che attraversa diversi universi sonori come pianista, compositore, arrangiatore e produttore artistico. Diplomato in pianoforte, da subito viaggia tra mondi musicali diversi. Si appassiona a strumenti a tasto di ogni genere, attraverso una ricerca sonora che caratterizza ogni sua collaborazione discografica e dal vivo. In qualità di produttore, arrangiatore e musicista – insieme a Federico Zampaglione e Luigi Pulcinelli – fa parte della band Tiromancino dal 2002 al 2005. Insieme a Zampaglione è autore del pluripremiato singolo Per me è importante, rimasto a lungo primo in classifica."
            },
            {
                id: "dodi-conti",
                name: "Dodi Conti",
                img: "dodi.png",
                link: "https://www.instagram.com/dodi1960/",
                bio: "Nata in Argentina, è un'attrice professionista dal 1998. Il suo esordio televisivo avviene nel programma televisivo Macao con la regia di Gianni Boncompagni. Nel 1998 è la protagonista del film Due volte nella vita, diretto dalla regista Emanuela Giordano. Nel 1999 interpreta Uga Fantozzi in Fantozzi 2000 - La clonazione. Nel 2005 ha partecipato alla sceneggiatura del film Gli occhi dell'altro del regista Gianpaolo Tescari."
            }
        ]
    },
    {
        id: "cucina",
        name: "Cucina",
        desc: "Il cuore della casa, dove si prepara il nutrimento.",
        image: "cucina.jpg",
        artists: [
            {
                id: "milko-maltosio",
                name: "Milko Maltosio",
                img: "milko.png",
                link: "https://nasa.gov",
                bio: "Cuoeta, chef a domicilio, disturbatore e affabulatore, presto sui vostri piatti."
            },
            {
                id: "chocolate-and-records",
                name: "Chocolate and Records",
                img: "chocolate.png",
                link: "https://www.instagram.com/chocoandrec/",
                bio: "Degustazioni, rituali, dischi, kombucha e cacao. Fermentazioni analogiche e Bean to Bar - A Roma -"
            }
        ]
    },
    {
        id: "cantina",
        name: "Cantina",
        desc: "Nella cantina buia dove noi.",
        image: "cantina.jpg",
        artists: [
            {
                id: "borstal",
                name: "Borstal",
                img: "borstal.jpeg",
                link: "",
                bio: "BORSTAL non compone musica: tortura la triade 'gesto-spazio-suono' finché non confessa dove nasconde l'estasi sensoriale. Più che un artista, è un architetto abusivo dell'udito che progetta odissee sonore in cui l'ascoltatore non è un ospite, ma un elemento strutturale e risonante."
            },
            {
                id: "lemon-lights",
                name: "Lemon Lights",
                img: "lemon.png",
                link: "https://www.instagram.com/lemonlightsofficial/",
                bio: "Lemon Lights è un produttore di Roma la cui musica naviga territori techno, IDM, deep e ambient."
            },
            {
                id: "lorenzo-benzoni",
                name: "Lorenzo Benzoni",
                img: "enzbenz.png",
                link: "https://www.instagram.com/lorenzobenzoni___/",
                bio: "WORK IN PROGRESS"
            },
            {
                id: "rome-in-reverse",
                name: "Rome in Reverse",
                img: "romeinreverse.png",
                link: "https://www.instagram.com/romeinreverse/",
                bio: "Rome in Reverse, il progetto solista dell'artista italiana Antonella Pacifico (con base a Copenhagen), ha fatto il suo debutto nel 2014, trovando rapidamente la sua nicchia nella affollata scena della musica elettronica. L'ambiente creato da Rome in Reverse è una collezione fusa di musica dance da club, trance-techno, ambient dub e suoni trip-hop onirici guidati da beat elettronici up/downtempo e occasionalmente accompagnati dalla sua voce emotiva."
            },
            {
                id: "la-banda",
                name: "LA POLIZIA DEI SENTIMENTI",
                img: "labanda.jpg",
                link: "https://www.instagram.com/la_polizia_dei_sentimenti/",
                bio: "La polizia dei sentimenti nasce a Roma nel 2026, con approccio romantico scrive canzoni di getto e consuma moltissime caramelle gommose. La polizia nasce come terzetto ma la formazione si allarga spesso fino a comprendere chitarre batteria tastiere e macchine rumorose."
            }
        ]
    },
    {
        id: "giardino",
        name: "Giardino",
        desc: "Uno spazio aperto dove la natura e il suono si incontrano.",
        image: "giardino.jpg",
        artists: [
            {
                id: "marla",
                name: "Marla",
                img: "marla.jpg",
                link: "https://www.instagram.com/marlamusicofficial_/",
                bio: "La musica esprime ciò che non può essere detto e su cui è impossibile restare in silenzio..."
            },
            {
                id: "hamaka",
                name: "Hamaka",
                img: "hamaka.png",
                link: "https://www.instagram.com/marina_on_mars/",
                bio: "È tempo di un po' di musica da Hamaka."
            },
            {
                id: "miriam-fornari",
                name: "Miriam Fornari",
                img: "miriam.png",
                link: "https://linktr.ee/miriamfornari",
                bio: "Il progetto musicale di Miriam Fornari è basato su una ricerca senza sosta, una ricerca della propria identità che passa attraverso la ricerca del proprio suono. Un suono nuovo, riconoscibile e sincero, che nasce attraverso le infinite combinazioni fra strumenti acustici, elettronici e il silenzio che ne rimane attorno, un dialogo fra vuoti e pieni, detti e non detti, coscienza e subconscio. Miriam Fornari (Assisi, 1995) è pianista, cantante, tastierista e compositrice, formata presso la Siena Jazz University. La sua tesi 'La ricerca del Silenzio' è stata pubblicata nel 2020 da Morlacchi Editore. Collabora con diversi progetti tra cui /handlogic, ELLE trio, Maseeni, Marla Green e Marta Capponi."
            },
            {
                id: "animal-house",
                name: "ANIMALE ARTIFICIALE",
                img: "animale-artificiale.jpg",
                link: "https://www.twitch.tv/animalhouse",
                bio: "Ogni tanto gli animali diversi si vedono che fanno le cose insieme."
            },
            {
                id: "nome-band-a-piacere",
                name: "Nome band a piacere",
                img: "nomeband.png",
                link: "https://bit.ly/noegofilez",
                bio: "Dal 2019 con furore. Diffida delle piattaforme, sempre tutto free e aggiornato su bit.ly/noegofilez"
            }
        ]
    },
    {
        id: "campetto",
        name: "Campetto",
        desc: "Nel campetto giocano gli animali.",
        image: "campetto.jpg",
        artists: [
            {
                id: "fuorirotta-e-sentinella",
                name: "Fuorirotta e Sentinella",
                img: "fuorirotta.png",
                link: "https://www.instagram.com/fuorirotta_e_sentinella/",
                bio: "Fuorirotta e Sentinella è il nome d’arte di Gianpiero Palermo, autore e musicista calabrese che debutta con Pe (Animal House, 2025). “Fuorirotta” perché esplora strade alternative, “Sentinella” perché si assicura che conducano a destinazione."
            },
            {
                id: "karenina",
                name: "Karenina",
                img: "karenina.png",
                link: "https://soundcloud.com/kareninapage",
                bio: "Partono nel 2010 come Triste Colore Rosa. Nel 2011 si ribattezzano Karenina e debuttano con l'album 'Il futuro che ricordavo' (2012), disco indie/pop molto apprezzato dalla critica. Dopo l'EP 'Verso' (2013), pubblicano 'Via Crucis' (2014), un concept album pop-rock d’autore che racconta un viaggio tra i fantasmi di un Paese tormentato."
            },
            {
                id: "zeus-febo",
                name: "Zeus Febo",
                img: "zeusfebo.png",
                link: "https://www.instagram.com/zeusfebo/",
                bio: "Nati nel quartiere popolare romano della Garbatella, dove ogni vicolo ha una storia e ogni bar un ritornello, gli ZeusFebo sono quattro amici che nel 2023 hanno deciso di trasformare le chiacchiere e le notti romane in canzoni: Zeus Febo Massimi, Andrea Tabolacci, Silvano Lama e Alessio Tabolacci."
            },
            {
                id: "qvinto",
                name: "Qvinto",
                img: "qvinto.png",
                link: "https://www.instagram.com/qvintofficial/",
                bio: "Il Qvinto a calcetto. «Restare Umani» è fuori per Animal House.",
                release: { title: "Restare Umani", url: "https://distrokid.com/hyperfollow/qvinto/restare-umani" }
            }
        ]
    }
];

const ROOM_I18N = {
    en: {
        osservatorio: { name: "Observatory", desc: "From the observatory you look at the stars." },
        salotto: { name: "Living room", desc: "The meeting place, where we chat and listen." },
        cucina: { name: "Kitchen", desc: "The heart of the house, where nourishment is prepared." },
        cantina: { name: "Cellar", desc: "In the dark cellar where we." },
        giardino: { name: "Garden", desc: "An open space where nature and sound meet." },
        campetto: { name: "Small field", desc: "In the small field, the animals play." }
    },
    fr: {
        osservatorio: { name: "Observatoire", desc: "Depuis l'observatoire on regarde les étoiles." },
        salotto: { name: "Salon", desc: "Le lieu de rencontre, où l'on discute et l'on écoute." },
        cucina: { name: "Cuisine", desc: "Le cœur de la maison, où l'on prépare la nourriture." },
        cantina: { name: "Cave", desc: "Dans la cave sombre où nous." },
        giardino: { name: "Jardin", desc: "Un espace ouvert où la nature et le son se rencontrent." },
        campetto: { name: "Petit terrain", desc: "Sur le petit terrain, les animaux jouent." }
    }
};

const BIO_I18N = {
    en: {
        "Corasan": "Corasan is a producer, DJ, and multi-instrumentalist. He loves painting music, video games, electric guitars, and synths.",
        "Carlo Martinelli": "At the origin of this existential, as well as verbal, drift is obviously the youthful loss of what could have been the mother tongue.",
        "Anthonio": "His sonic identity is like that of a commuter who never gets off at any stop... pure electronics and electro-acoustic composition obsess his research. Sound diffusion and real-time composition are his îles flottantes.",
        "Vera Di Lecce": "Vera Di Lecce is a musician, singer, and performer from Salento. In her research, she intertwines the Salento tradition with contemporary languages, exploring the voice as an instrument of liberation and grounding. Her practice spans archaic singing, electronic experimentation, and performance understood as a collective rite.",
        "Falco": "I've been playing for a long time. I love music and not so much the backstage. The part of the stage with shadows and low lights is my favorite.",
        "Cristõf": "Cristõf is the electroacoustic music project by Marina Cristofalo, a musician known for the dream pop / shoegaze project Lilies on Mars. Cristõf pushes her research towards a radical exploration of sound, treating it as living matter and expressive force.",
        "No Lucifer": "No Lucifer is an alt-rock band from Rome. Layered guitars, direct but distant vocals, and essential rhythm. The sound blends 90s alt-rock with dark post-punk hues. Influences include: Slint, Interpol, Catherine Wheel, Protomartyr.",
        "Le Capre a Sonagli": "Originally from Bergamo, the band has always explored stoner folk territories, without giving up delving into psychedelia, adopting tribal rhythms and everything that punk means, between obsessed grooves and schizophrenic rock drifts. Active since 2011, it has a long career of tours, records, and awards behind it. In 2023, they released the EP 'Funeral Rave Party', which marks a new path, consistent with the previous one, made of techno-inspired afrobeat grooves and alienating punk. On January 31, 2025, 'Cream the Green Butter' was released, followed on March 28 by 'Cadillac and Unicorn' and on August 29 by 'Uroboro Express': three unreleased singles born under the sign of Carosello 2084 MHz, their new narrative in songs, crazy splinters of a dystopian future.",
        "Fisheye": "Andrea Pesce, aka Fisheye, is an eclectic artist who crosses different sonic universes as a pianist, composer, arranger, and artistic producer. A piano graduate, he immediately travels between different musical worlds. He is passionate about keyboard instruments of all kinds, through a sound research that characterizes every one of his recording and live collaborations. As a producer, arranger, and musician – together with Federico Zampaglione and Luigi Pulcinelli – he was part of the band Tiromancino from 2002 to 2005. Together with Zampaglione, he co-authored the award-winning single 'Per me è importante', which stayed at the top of the charts for a long time.",
        "Dodi Conti": "Born in Argentina, she has been a professional actress since 1998. Her television debut took place in the TV show 'Macao', directed by Gianni Boncompagni. In 1998, she starred in the film 'Due volte nella vita', directed by Emanuela Giordano. In 1999, she played Uga Fantozzi in 'Fantozzi 2000 - La clonazione'. In 2005, she participated in the screenplay for the film 'Gli occhi dell'altro', directed by Gianpaolo Tescari.",
        "Milko Maltosio": "Cuoeta, private chef, provocateur and storyteller, coming soon to your plates.",
        "Chocolate and Records": "Tastings, rituals, records, kombucha and cocoa. Analog fermentations and Bean to Bar - In Rome -",
        "Borstal": "BORSTAL does not compose music: it tortures the 'gesture-space-sound' triad until it confesses where it hides sensory ecstasy. More than an artist, he is an unlicensed architect of hearing who designs sonic odysseys where the listener is not a guest, but a structural and resonant element.",
        "Lemon Lights": "Lemon Lights is a producer from Rome whose music navigates both techno, IDM territories, deep and ambient.",
        "Lorenzo Benzoni": "WORK IN PROGRESS",
        "Rome in Reverse": "Rome in Reverse, the solo project of the Italian-born, Copenhagen-based artist Antonella Pacifico, made its debut in 2014 and quickly found its niche within the crowded electronic music scene. The environment created by Rome in Reverse is a fused collection of club dance music, trance-techno, ambient dub, and dreamlike trip-hop sounds driven by electronic up/downtempo beats and occasionally accompanied by her emotional voice.",
        "LA POLIZIA DEI SENTIMENTI": "La Polizia dei Sentimenti was formed in Rome in 2026. With a romantic approach, the band writes songs spontaneously and consumes vast quantities of gummy sweets. Originally a trio, the line-up often expands to include guitars, drums, keyboards and noisy machines.",
        "Marla": "Music expresses that which cannot be said and on which it is impossible to be silent...",
        "Hamaka": "It's time for a bit of music from Hamaka.",
        "Miriam Fornari": "Miriam Fornari's musical project is based on an endless search for identity through the search for one's own sound. A new, sincere sound born from the infinite combinations of acoustic and electronic instruments and the silence around them—a dialogue between empty and full, said and unsaid, consciousness and subconscious. Miriam Fornari (Assisi, 1995) is a pianist, singer, keyboardist, and composer, trained at Siena Jazz University. Her thesis 'The Search for Silence' was published in 2020 by Morlacchi Editore. She collaborates with various projects including /handlogic, ELLE trio, Maseeni, Marla Green, and Marta Capponi.",
        "ANIMALE ARTIFICIALE": "Every now and then, different animals see each other and do things together.",
        "Nome band a piacere": "Since 2019 with fury. Beware of platforms, everything is always free and updated at bit.ly/noegofilez",
        "Fuorirotta e Sentinella": "Fuorirotta e Sentinella is the stage name of Gianpiero Palermo, a Calabrian author and musician who debuts with Pe (Animal House, 2025). 'Fuorirotta' (Off-course) because he explores alternative paths, 'Sentinella' (Sentry) because he ensures they reach their destination.",
        "Karenina": "Starting in 2010 as Triste Colore Rosa. In 2011 they rebranded as Karenina and debuted with the album 'Il futuro che ricordavo' (2012), an indie/pop record highly acclaimed by critics. After the EP 'Verso' (2013), they released 'Via Crucis' (2014), a concept pop-rock album telling a journey through the ghosts of a troubled country.",
        "Zeus Febo": "Born in the popular Roman neighborhood of Garbatella, where every alley has a story and every bar has a chorus, ZeusFebo are four friends who in 2023 decided to turn Roman chats and nights into songs: Zeus Febo Massimi, Andrea Tabolacci, Silvano Lama, and Alessio Tabolacci.",
        "Qvinto": "Qvinto at five-a-side soccer. “Restare Umani” is out on Animal House."
    },
    fr: {
        "Corasan": "Corasan est un producteur, DJ et multi-instrumentiste. Il aime peindre la musique, les jeux vidéo, les guitares électriques et les synthés.",
        "Carlo Martinelli": "À l'origine de cette dérive existentielle, ainsi que verbale, il y a bien sûr la perte juvénile de ce qui aurait pu être la langue maternelle.",
        "Anthonio": "Son identité sonore est celle d'un banlieusard qui ne descend à aucun arrêt... l'électronique pure et la composition électroacoustique obsèdent sa recherche. La diffusion sonore et la composition en temps réel sont ses îles flottantes.",
        "Vera Di Lecce": "Vera Di Lecce est une musicienne, chanteuse et performeuse originaire du Salento. Dans sa recherche, elle entrelace la tradition du Salento avec les langages contemporains, explorant la voix comme un instrument de libération et d'enracinement. Sa pratique traverse le chant archaïque, l'expérimentation électronique et la performance comprise comme un rite collectif.",
        "Falco": "Je joue depuis longtemps. J'adore la musique et un peu moins les coulisses. La partie de la scène avec de l'ombre et des lumières basses est ma préférée.",
        "Cristõf": "Cristõf est le projet de musique électroacoustique de Marina Cristofalo, musicienne connue pour le projet dream pop / shoegaze Lilies on Mars. Cristõf pousse sa recherche vers une exploration radicale du son, le traitant comme une matière vivante et une force expressive.",
        "No Lucifer": "No Lucifer est un groupe alt-rock de Rome. Guitares superposées, voix directe mais distante et rythme essentiel. Le son fusionne l'alt-rock des années 90 avec des teintes post-punk sombres. Influences : Slint, Interpol, Catherine Wheel, Protomartyr.",
        "Le Capre a Sonagli": "Originaires de Bergame, le groupe a toujours exploré les territoires stoner folk, sans renoncer à plonger les mains dans la psychédélie, en adoptant des rythmes tribaux et tout ce que signifie le punk, entre grooves obsédés et dérives rock schizophréniques. Actif depuis 2011, il a derrière lui une longue carrière faite de tournées, de disques et de récompenses. En 2023, ils publient l'EP 'Funeral Rave Party' qui marque un nouveau chemin, cohérent avec le précédent, fait de grooves afrobeat d'inspiration techno et de punk aliénant. Le 31 janvier 2025 sort 'Cream the Green Butter', suivi le 28 mars par 'Cadillac and Unicorn' et le 29 août par 'Uroboro Express' : trois singles inédits nés sous le signe de Carosello 2084 MHz, leur nouvelle narration en chansons, éclats fous d'un futur dystopique.",
        "Fisheye": "Andrea Pesce, alias Fisheye, est un artiste éclectique qui traverse différents univers sonores en tant que pianiste, compositeur, arrangeur et producteur artistique. Diplômé en piano, il voyage immédiatement entre différents mondes musicaux. Il est passionné par les instruments à clavier de toutes sortes, à travers une recherche sonore qui caractérise chacune de ses collaborations discographiques et live. En tant que producteur, arrangeur et musicien – avec Federico Zampaglione et Luigi Pulcinelli – il a fait partie du groupe Tiromancino de 2002 à 2005. Avec Zampaglione, il est l'auteur du single primé 'Per me è importante', resté longtemps numéro un au classement.",
        "Dodi Conti": "Née en Argentine, elle est actrice professionnelle depuis 1998. Ses débuts à la télévision ont eu lieu dans l'émission 'Macao', réalisée par Gianni Boncompagni. En 1998, elle joue le rôle principal dans le film 'Due volte nella vita', réalisé par Emanuela Giordano. En 1999, elle incarne Uga Fantozzi dans 'Fantozzi 2000 - La clonazione'. En 2005, elle a participé au scénario du film 'Gli occhi dell'altro', réalisé par Gianpaolo Tescari.",
        "Milko Maltosio": "Cuoeta, chef à domicile, provocateur et conteur, bientôt dans vos assiettes.",
        "Chocolate and Records": "Dégustations, rituels, disques, kombucha et cacao. Fermentations analogiques et Bean to Bar - À Rome -",
        "Borstal": "BORSTAL ne compose pas de musique : il torture la triade 'geste-espace-son' jusqu'à ce qu'elle avoue où elle cache l'extase sensorielle. Plus qu'un artiste, c'est un architecte illégal de l'ouïe qui conçoit des odyssées sonores où l'auditeur n'est pas un invité, mais un élément structurel et résonnant.",
        "Lemon Lights": "Lemon Lights est un producteur romain dont la musique navigue entre techno, IDM, deep et ambient.",
        "Lorenzo Benzoni": "WORK IN PROGRESS",
        "Rome in Reverse": "Rome in Reverse, le projet solo de l'artiste italienne Antonella Pacifico (basée à Copenhague), a fait ses débuts en 2014, trouvant rapidement sa place sur la scène bondée de la musique électronique. L'environnement créé par Rome in Reverse est une collection fusionnée de musique dance de club, trance-techno, ambient dub et de sons trip-hop oniriques, portés par des beats électroniques up/downtempo et parfois accompagnés de sa voix émotionnelle.",
        "LA POLIZIA DEI SENTIMENTI": "La Polizia dei Sentimenti naît à Rome en 2026. Avec une approche romantique, le groupe écrit des chansons d’un seul jet et consomme énormément de bonbons gélifiés. Né en trio, le groupe élargit souvent sa formation pour y inclure guitares, batterie, claviers et machines bruyantes.",
        "Marla": "La musique exprime ce qui ne peut être dit et sur quoi il est impossible de rester silencieux...",
        "Hamaka": "Il est temps d'écouter un peu de musique de Hamaka.",
        "Miriam Fornari": "Le projet musical de Miriam Fornari est fondé sur une recherche incessante de son identité à travers la quête de son propre son. Un son nouveau et sincère, né des combinaisons infinies entre instruments acoustiques, électroniques et le silence qui les entoure ; un dialogue entre vides et pleins, dits et non-dits, conscience et subconscient. Miriam Fornari (Assise, 1995) est pianiste, chanteuse, claviériste et compositrice, formée à la Siena Jazz University. Sa thèse 'La recherche du silence' a été publiée en 2020 par Morlacchi Editore. Elle collabore avec divers projets dont /handlogic, ELLE trio, Maseeni, Marla Green et Marta Capponi.",
        "ANIMALE ARTIFICIALE": "De temps en temps, différents animaux se retrouvent pour faire des choses ensemble.",
        "Nome band a piacere": "Depuis 2019 avec fureur. Méfiez-vous des plateformes, tout est toujours gratuit et mis à jour sur bit.ly/noegofilez",
        "Fuorirotta e Sentinella": "Fuorirotta e Sentinella est le nom de scène de Gianpiero Palermo, auteur et musicien calabrais qui fait ses débuts avec Pe (Animal House, 2025). 'Fuorirotta' (Hors-piste) car il explore des chemins alternatifs, 'Sentinella' (Sentinelle) car il s'assure qu'ils arrivent à destination.",
        "Karenina": "Débutant en 2010 sous le nom de Triste Colore Rosa. En 2011, ils sont rebaptisés Karenina et débutent avec l'album 'Il futuro che ricordavo' (2012), un disque indie/pop très apprécié par la critique. Après l'EP 'Verso' (2013), ils publient 'Via Crucis' (2014), un concept-album pop-rock d'auteur racontant un voyage parmi les fantômes d'un pays tourmenté.",
        "Zeus Febo": "Nés dans le quartier populaire romain de la Garbatella, où chaque ruelle a une histoire et chaque bar un refrain, ZeusFebo sont quatre amis qui, en 2023, ont décidé de transformer les bavardages et les nuits romaines en chansons : Zeus Febo Massimi, Andrea Tabolacci, Silvano Lama et Alessio Tabolacci.",
        "Qvinto": "Qvinto au foot à cinq. « Restare Umani » est sorti chez Animal House."
    }
};

function roomText(room) {
    return (ROOM_I18N[LANG] && ROOM_I18N[LANG][room.id]) || { name: room.name, desc: room.desc };
}

function artistBio(artist) {
    return (BIO_I18N[LANG] && BIO_I18N[LANG][artist.name]) || artist.bio;
}

function h(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

const LINK_ICONS = {
    instagram: {
        label: "Instagram",
        svg: '<path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 3.8 7.6v8.8A3.6 3.6 0 0 0 7.6 20.4h8.8a3.6 3.6 0 0 0 3.8-3.8V7.6A3.6 3.6 0 0 0 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/>'
    },
    soundcloud: {
        label: "SoundCloud",
        svg: '<path d="M17.3 17.6H7.6a3.7 3.7 0 0 1-.4-7.38 5 5 0 0 1 9.7-.55 3.4 3.4 0 0 1 .4 6.93z"/>'
    },
    twitch: {
        label: "Twitch",
        svg: '<path d="M4.3 1 2 4.2v14.2h4.6V23l3.9-4.6h3.3L22 12.2V1H4.3zm15.1 10.4-3.3 3.3h-3.3l-3 3v-3H6.6V3.2h12.8v8.2zM14.2 6.2v4.6h-1.6V6.2h1.6zm-4.2 0v4.6H8.4V6.2h1.6z"/>'
    },
    linktree: {
        label: "Linktree",
        svg: '<path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>'
    },
    web: {
        label: "Sito",
        svg: '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>'
    }
};

function linkDestination(url) {
    let host = "";
    try {
        host = new URL(url).hostname.replace(/^www\./, "");
    } catch {
        host = "";
    }
    if (host === "instagram.com" || host.endsWith(".instagram.com")) return LINK_ICONS.instagram;
    if (host === "soundcloud.com" || host.endsWith(".soundcloud.com")) return LINK_ICONS.soundcloud;
    if (host === "twitch.tv" || host.endsWith(".twitch.tv")) return LINK_ICONS.twitch;
    if (host === "linktr.ee" || host.endsWith(".linktr.ee")) return LINK_ICONS.linktree;
    return { ...LINK_ICONS.web, label: ui.site };
}

function linkIcon(url) {
    const destination = linkDestination(url);
    const link = document.createElement("a");
    link.className = "inline-grid h-9 w-9 place-items-center self-start rounded-full border border-orange/70 text-orange transition-colors hover:bg-orange hover:text-night";
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", destination.label);
    link.title = destination.label;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "h-5 w-5 fill-current");
    svg.innerHTML = destination.svg;
    link.append(svg);
    return link;
}

function spotifyPlayer(artist, spotifyPath) {
    const panel = h("div", "min-w-0 max-[359px]:-mx-[17px]");
    const iframe = document.createElement("iframe");
    iframe.title = `Spotify · ${artist.name}`;
    iframe.width = "100%";
    iframe.height = "152";
    iframe.loading = "lazy";
    iframe.className = "block w-full rounded-xl border-0";
    iframe.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "");
    iframe.src = `https://open.spotify.com/embed/${spotifyPath}?theme=0`;
    panel.append(iframe);
    return panel;
}

function emptyVisibility() {
    return { hiddenArtists: new Set(), hiddenPlayers: new Set() };
}

function loadVisibility() {
    return fetch("visibility.json", { cache: "no-cache" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
            if (!data || typeof data !== "object") return emptyVisibility();
            const artists = Array.isArray(data.hiddenArtists) ? data.hiddenArtists : [];
            const players = Array.isArray(data.hiddenPlayers) ? data.hiddenPlayers : [];
            return {
                hiddenArtists: new Set(artists),
                hiddenPlayers: new Set(players)
            };
        })
        .catch(() => emptyVisibility());
}

function artistCard(artist, delay, showPlayer) {
    const card = h("article", "reveal flex flex-col gap-4 rounded-2xl border border-tan/40 bg-white/5 p-4");
    card.style.transitionDelay = `${delay}ms`;

    const photo = document.createElement("img");
    photo.src = IMG + artist.img;
    photo.alt = artist.name;
    photo.loading = "lazy";
    photo.decoding = "async";
    const photoFit = artist.id === "animal-house" ? "object-contain bg-night/55" : "object-cover";
    photo.className = `aspect-square w-full rounded-xl md:w-36 md:shrink-0 ${photoFit}`;
    const profile = h("div", "flex flex-1 min-w-0 flex-col gap-4 md:flex-row");
    profile.append(photo);
    card.append(profile);

    const body = h("div", "flex min-w-0 flex-1 flex-col gap-3");
    body.append(h("h4", "text-lg uppercase tracking-wide", artist.name));
    body.append(h("p", "text-sm leading-relaxed text-cream/80", artistBio(artist)));

    if (artist.link.startsWith("http")) body.append(linkIcon(artist.link));

    profile.append(body);
    if (showPlayer) {
        const spotifyPath = SPOTIFY_RELEASES[artist.id];
        const player = spotifyPath ? spotifyPlayer(artist, spotifyPath) : null;
        if (player) card.append(player);
        if (artist.release) {
            const text = player ? ui.otherPlatforms : `${ui.listen} · ${artist.release.title}`;
            const className = player
                ? "mt-1 inline-block text-[0.65rem] text-tan underline hover:text-orange max-[359px]:ml-[17px]"
                : "mt-auto self-start text-sm text-orange underline";
            const listen = h("a", className, text);
            listen.href = artist.release.url;
            listen.target = "_blank";
            listen.rel = "noopener noreferrer";
            (player || body).append(listen);
        }
    }
    return card;
}

function renderRooms(visibility) {
    const index = document.getElementById("room-index");
    const rooms = document.getElementById("rooms");
    const scroller = h("div", "room-index mx-auto flex max-w-6xl gap-6 overflow-x-auto px-5 py-3 text-xs uppercase tracking-[0.18em]");
    let shown = 0;

    ROOMS.forEach((room) => {
        const artists = room.artists.filter((artist) => !visibility.hiddenArtists.has(artist.id));
        if (!artists.length) return;

        const text = roomText(room);
        const anchor = h("a", "room-link shrink-0", text.name);
        anchor.href = `#room-${room.id}`;
        anchor.dataset.roomLink = room.id;
        scroller.append(anchor);

        const block = h("section", `room ${shown ? "border-t border-tan/25" : ""} py-14 md:py-16`);
        shown += 1;
        block.id = `room-${room.id}`;

        const head = h("div", "grid items-end gap-6 md:grid-cols-[16rem_1fr]");
        const image = document.createElement("img");
        image.src = IMG + room.image;
        image.alt = text.name;
        image.loading = "lazy";
        image.decoding = "async";
        image.className = "aspect-[4/3] w-full rounded-2xl border border-tan/40 object-cover";
        const copy = h("div");
        copy.append(h("h3", "text-3xl uppercase md:text-4xl", text.name));
        copy.append(h("p", "mt-3 max-w-xl text-cream/80", text.desc));
        head.append(image, copy);

        const grid = h("div", "mt-8 grid gap-5 md:grid-cols-2");
        artists.forEach((artist, i) => {
            grid.append(artistCard(artist, (i % 4) * 70, !visibility.hiddenPlayers.has(artist.id)));
        });
        block.append(head, grid);
        rooms.append(block);
    });

    index.append(scroller);
    return scroller;
}

function watchRooms(scroller) {
    const links = [...scroller.querySelectorAll("[data-room-link]")];
    let currentId = "";
    const setActive = (id) => {
        if (id === currentId) return;
        currentId = id;
        links.forEach((link) => {
            const on = link.dataset.roomLink === id;
            link.classList.toggle("is-active", on);
            if (on) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
        });
        const current = links.find((link) => link.dataset.roomLink === id);
        if (!current) return;
        const start = scroller.scrollLeft;
        const end = start + scroller.clientWidth;
        const linkStart = current.offsetLeft;
        const linkEnd = linkStart + current.offsetWidth;
        if (linkStart < start || linkEnd > end) {
            scroller.scrollTo({
                left: linkStart - scroller.clientWidth / 2 + current.offsetWidth / 2,
                behavior: "smooth"
            });
        }
    };

    const rooms = [...document.querySelectorAll(".room")];
    const update = () => {
        const marker = 160;
        let id = rooms[0]?.id.replace("room-", "") || "";
        rooms.forEach((room) => {
            if (room.getBoundingClientRect().top <= marker) id = room.id.replace("room-", "");
        });
        if (id) setActive(id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
}

function watchReveals() {
    const nodes = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
        nodes.forEach((node) => node.classList.add("in"));
        return;
    }
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("in");
            io.unobserve(entry.target);
            if (entry.target.tagName === "ARTICLE") {
                entry.target.addEventListener("transitionend", () => {
                    entry.target.style.transitionDelay = "";
                }, { once: true });
            }
        });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    nodes.forEach((node) => io.observe(node));
}

function cyclePartyWord() {
    const word = document.getElementById("party-word");
    const words = ui.words;
    let index = 0;
    word.textContent = words[0];
    window.setInterval(() => {
        word.classList.add("is-out");
        window.setTimeout(() => {
            index = (index + 1) % words.length;
            word.textContent = words[index];
            word.classList.remove("is-out");
        }, 380);
    }, 2600);
}

function stickNav() {
    const nav = document.getElementById("nav");
    const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
}

document.addEventListener("DOMContentLoaded", () => {
    loadVisibility().then((visibility) => {
        const scroller = renderRooms(visibility);
        document.querySelectorAll("#party iframe").forEach((video, index) => {
            video.src = `https://www.youtube-nocookie.com/embed/${YOUTUBE_IDS[index]}`;
        });
        watchRooms(scroller);
        watchReveals();
        cyclePartyWord();
        stickNav();
    });
});
