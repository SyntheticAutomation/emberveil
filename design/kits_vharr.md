# Vharr Dominion — signature kits

Kits: `sigkits/vharr.js` (36 commanders). Values from `tools/kitcheck.js value=1` (leader 3★ / 6★, partner Wynn,
mixed army vs camp). "fired" = share of the 270 check battles in which the kit acted.
Faction spine: mobility (withdraw, feint, remount), the hunt (marks, line-hunting, run-downs), timing (held draws,
moonrise, forecasts, couriers, relay roads), encirclement scaled by troop-line count, and the steppe's own
seasons and weather. Only Kara carries the feigned-flight idea.

Currency map (P = produces, C = consumes):
Moves — P: oktay, alpaslan, temur, nergui, tengri · C: chaghan, yesun, dorgon, ayla, nergui (quiet rounds), ulagchi
Openers — P: altan, alpaslan, gerel, oyunaa, odval, khulan, ulagchi, asena · C: yesun 6★
Marks — P: batu, ayla, sarnai, kara, ilkay, tumen, asena, jorgal · C: arslan, ilkay, temurek 5★, tumen 5★
Hexes — P: borte, ayla, chaghan, dorgon, tengri · C: tuyaa (on her own host), sechen (extends), nergui 5★
Fallen — P: temur (sacrifice) · C: kutlu, altantsetseg (both sides), asena
Temporary troops — P: gerel, bekir, asena, jorgal (turncoats), erdene 6★, temurek 6★ · C: temur (spends them), asena (Howl), jorgal 6★
Delays — P: saran, oktay, oyunaa, ulagchi, temurek, gerel · C: oktay (hastens), batbayar 3★, tumen 3★, saran 5★ (amplify), arigh 3★ / ulagchi 5★ (delay enemy's)
Duration — P: orkhan, arigh, batbayar (rest), altan/dorgon/kara/arigh (rout refusals) · C: arigh, ilkay, sechen
Morale — P: borte, sorkhan, bekir, temurek · C: borte, sorkhan, ilkay (morale gap), kara (wavering trigger)
Boons — C: batu (steals at 5★), odval 3★, ilkay 6★, sorkhan 6★, sechen (own and enemy boons)
Withdraw — P: khulan (engine K.withdraw) · Composition — erdene (remount)

---

### batu — Batu Kara, Dust Rider · Vharr · Common
- Fantasy: three summers on the salt flats without seeing a wall; he does not believe in them.
- Old: Dust Devil: opening burst + guard.
- New: **Saltflat Run** (Wallbreaker) — each run cancels the enemy's strongest guard boon outright, and every guard torn down shortens the wait for the next run (3 rounds, then 2, then every round). With no guard up he lays their pike line open.
- Trigger: runs on a shrinking timer · Payoff: guards erased; a run that accelerates against turtles.
- Stars: 3★ 2 marks per run · 5★ after each run his riders cut into their archers · 6★ a city's walls come down on his first run and stay down.
- Synergies: anti-turtle, anti-guard partners; marks for arslan/ilkay · Counterplay: boonless enemies give him only the pike run.
- Value (values.js n=30, camp/horde/archers/warlord/city): +4.6/+6.0/+4.6/+4.1/+4.6% · 6★ +7.5% · Status: redesigned after audit (§2: removes guards and accelerates; boon theft dropped), checked

### ayla — Ayla Demir, Ironstring · Vharr · Common
- Fantasy: bowstrings braided with iron wire, and the patience to match.
- Old: Ironstring Draw: burst every 3 rounds.
- New: **Iron Patience** (Held Draw) — she holds a draw; the first enemy move after it is answered at once by an arrow that grows with every round held. Six rounds and the string sings on its own.
- Trigger: any enemy move · Payoff: direct losses ∝ rounds held.
- Stars: 3★ marks = rounds held · 5★ a 4+ round draw smothers their next move · 6★ keeps half the draw after loosing.
- Synergies: enemies that act often (warlords, PvP); pairs with kits that delay enemy moves (longer draws) · Counterplay: act early and often to keep her arrows small.
- Value: 3★ +5.5% · 6★ +7.9% · fired 100% · Status: implemented, checked

### orkhan — Orkhan Saltsteppe, Caravan Guard · Vharr · Common
- Fantasy: has guarded the salt caravans since he could sit a horse; salt is his trade and his weapon.
- Old: Caravan Ring: guard when low.
- New: **Salt the Earth** (Salt) — each round he salts the enemy line that bled most; salted lines can never regain troops (healing, raising, reinforcements, returning turncoats are taken back) and lose 1% more each round.
- Trigger: the enemy's worst-hit line · Payoff: anti-heal lock + attrition.
- Stars: 3★ each new salting steadies his host · 5★ losses on salted lines count double for his side's fallen-counters (altantsetseg) · 6★ from round 6 every line is salted.
- Synergies: hard counter to healers, raisers and reinforcement camps; feeds fallen consumers · Counterplay: enemies that never heal only face the attrition.
- Value: +3.2/+4.1/+3.7/+4.6/+3.7% · 6★ +4.1% · Status: redesigned after audit (the wagon ring belongs to adaeze), checked

### tuyaa — Tuyaa Brightfelt, Felt Maker · Vharr · Common
- Fantasy: her felt keeps out arrows, snow and the worst of the wind.
- Old: Felt Shields: opening guard + mend.
- New: **Wet Felt** (Hex Soak) — hexes on her host are soaked away and each becomes a felt screen; a screen softens the next heavy round. Starts with extra felt vs archers.
- Trigger: hexes landing / a heavy incoming round · Payoff: cleanse + per-round damage cut.
- Stars: 3★ every 2nd soak is reflected back · 5★ below half, felt becomes yurts (morale) · 6★ new felt every 3 rounds.
- Synergies: hard counter to hex-heavy foes (Duskmere); feeds on enemy hexers · Counterplay: hexless, archerless enemies leave her with one felt.
- Value: 3★ +10.4% · 6★ +18.1% · fired 100% · Status: implemented, checked

### bekir — Bekir Dustwhistle, Herd Boy Grown · Vharr · Common
- Fantasy: commands a thousand horses with one whistle; soldiers are easier.
- Old: Whistle Signal: opening rally.
- New: **One Whistle** (Horse-Caller) — every 2 rounds enemy horses throw their riders (scaled by rider share) and shake; against a host with no horses, his own herd charges instead.
- Trigger: every 2 rounds, reading the enemy's rider share · Payoff: line losses + morale, or a strike.
- Stars: 3★ half the bolted horses join him for 3 rounds · 5★ Stampede: sacrifices 2% of his own riders into their largest line, two of theirs per rider · 6★ each whistle weakens them by rider share.
- Synergies: hard counter to cavalry; a Common sacrifice producer (altantsetseg 5★, sacrifice payoffs) · Counterplay: the stampede costs riders every whistle.
- Value (values.js, 3★ camp/horde/archers/warlord/city): +9.9/+12.4/+4.1/+11.4/+13.4% · 6★ +16.0% · Status: redesigned after audit (5★ sacrifice, no-horse fallback in base), checked

### nergui — Nergui Stoneface, Yurt Smith · Vharr · Common
- Fantasy: "no one" — the spirits never notice him. The enemy does, too late.
- Old: Hot Rivets: round-2 burst.
- New: **Nobody's Rivets** (Unnoticed) — after each round the enemy made no move, an unstoppable rivet cart fires.
- Trigger: quiet enemy rounds · Payoff: small direct hits that cannot be smothered.
- Stars: 3★ consecutive quiet rounds heat the rivets · 5★ every smother/capture his side lands fires a cart at once · 6★ carts leave them exposed.
- Synergies: the silencers and capturers of every faction (tengri 3★, odval, dorgon 6★); good vs hordes with few moves · Counterplay: an enemy that acts every round.
- Value: 3★ +6.0% · 6★ +8.4% · fired 100% · Status: implemented, checked

### sarnai — Sarnai Rosewind, Steppe Archer · Vharr · Common
- Fantasy: shoots roses off the bush at a gallop, for fun.
- Old: Rose Volley: periodic burst.
- New: **Rose off the Bush** (Line Eraser) — every 2 rounds she shoots their smallest troop line; when it is nearly gone, she picks it clean and the whole line leaves the field.
- Trigger: smallest line under 15% of its start · Payoff: a line erased + morale shake.
- Stars: 3★ 2 marks per rose · 5★ a free shot after each rose · 6★ one-line enemies take double shots.
- Synergies: strips enemy line diversity (breaks their counters, their own encirclements); marks for hunters · Counterplay: mono-line armies.
- Value: 3★ +9.4% · 6★ +11.4% · fired 100% · Status: implemented, checked

### altan — Altan Khesig, Guard of the Yurt · Vharr · Uncommon
- Fantasy: bodyguard to three warlords, and outlived them all.
- Old: Yurt Guard: guard when low.
- New: **Yurt Ring** (Bodyguard) — 60% of blows aimed at archers and engines fall on his riders instead, 40% lighter, until the riders fall below 40%.
- Trigger: opening, lasts while riders hold · Payoff: kill redirection; counter-charge on breaking.
- Stars: 3★ the break lands a charge per round held · 5★ first rout refused while the ring holds · 6★ the ring re-forms once.
- Synergies: makes archer/siege-heavy builds viable (chaghan, sorkhan, saran) · Counterplay: kill the riders first; armies without riders get nothing.
- Value: 3★ +6.0% · 6★ +6.5% · fired 100% (situational: strongest with fragile archer/siege armies) · Status: implemented, checked

### borte — Börte Ulaankhan, Red Horizon · Vharr · Uncommon
- Fantasy: her red banner is the last thing they see on the horizon.
- Old: Red Horizon: opening weaken + burst.
- New: **Red Horizon** (Dread) — each round the enemy bleeds faster, their morale sinks extra; below 45 morale her archers volley into the turned backs.
- Trigger: winning rounds; enemy morale < 45 · Payoff: morale cascade + volleys.
- Stars: 3★ volleys shake again by kills · 5★ a volley that leaves them under 20 breaks them · 6★ the enemy opens shaken.
- Synergies: morale payoffs (sorkhan, ilkay); burst partners · Counterplay: morale-immune foes, losing rounds.
- Value: 3★ +6.0% · 6★ +15.5% · fired 79% · Status: implemented, checked

### alpaslan — Alpaslan Ironmane, Horse Breaker · Vharr · Uncommon
- Fantasy: breaks horses nobody else can ride, then rides them to war.
- Old: Breaking Charge: opening burst.
- New: **Unbroken Stallion** (Taming) — each round a wild charge (big strike) or a buck (nothing); three bucks break the stallion, which then charges steadily every round (form: Horse Breaker).
- Trigger: random each round, tameness grows · Payoff: swingy early, reliable late.
- Stars: 3★ bucks weaken the enemy · 5★ broken charges hit archers · 6★ breaking it panics enemy horses.
- Synergies: move-counters (chaghan, yesun) love the per-round acts · Counterplay: none direct — variance is the cost.
- Value: 3★ +7.5% · 6★ +10.4% · fired 100% · Status: implemented, checked

### gerel — Gerel Lanternsong, Night Rider · Vharr · Uncommon
- Fantasy: hangs lanterns on riderless horses and attacks from the dark beside them.
- Old: Lantern Feint: opening weaken + burst.
- New: **Lantern Horses** (Decoys) — opens with decoy horses (temporary troops) that soak blows; as they burn low on the third round, she strikes from the dark.
- Trigger: opening; round 3 · Payoff: decoys, then a strike.
- Stars: 3★ every lantern horse lost feeds the strike (kills scaled by decoys lost) · 5★ she cuts the remaining decoys loose: sacrificed, each takes one of theirs · 6★ cover while the lanterns burn.
- Synergies: Uncommon sacrifice producer; asena/temur want the decoys alive (anti-synergy with her 5★) · Counterplay: wide hits kill decoys early (but feed 3★).
- Value: 3★ +7.9/+8.9/+7.5/+8.4/+8.4% · 6★ +18.1% · Status: redesigned after audit (3★ and 5★ replaced; smother removed), checked

### kutlu — Kutlu Waterfinder, Well Digger · Vharr · Uncommon
- Fantasy: found water in eleven deserts.
- Old: Sweet Water: mend when low.
- New: **The Eleventh Well** (Wells) — a fifth of everyone who falls is only "thirsty"; every 4th round a well is found and they rise.
- Trigger: rounds 4, 8, … · Payoff: timed raise of stored losses.
- Stars: 3★ a heavy round makes him dig at once · 5★ wells lift morale · 6★ below a third, a last well twice as deep.
- Synergies: sacrificers (temur) refill his thirst; long fights · Counterplay: short decisive battles end before the well.
- Value: 3★ +11.9% · 6★ +19.2% · fired 96% · Status: implemented, checked

### oyunaa — Oyunaa Skyreader, Shaman of the Blue Sky · Vharr · Uncommon
- Fantasy: the sky mostly talks to her about the weather; sometimes about war.
- Old: Sky Sign: opening weaken + rally.
- New: **Forecast** (Weather) — announces weather 2–3 rounds ahead (wind, hail, fog, or a useless clear sky), it lands, she reads again.
- Trigger: chained delays · Payoff: varied effects; players read the forecast in the log.
- Stars: 3★ no clear skies · 5★ weather timed to the enemy's next move · 6★ every third forecast is a storm (all three).
- Synergies: hasteners (oktay, batbayar, tumen) bring the weather sooner; amplifiers (saran 5★) · Counterplay: delayFoe effects push her sky away.
- Value: 3★ +5.1% · 6★ +8.4% · fired 100% · Status: implemented, checked

### temur — Temür Anvilback, Camp Engineer · Vharr · Uncommon
- Fantasy: builds siege engines out of the camp, including the camp.
- Old: Steppe Trebuchet: round-2 burst.
- New: **Yurt-Pole Trebuchet** (Engine Builder) — every 3 rounds a part is built by spending temporary troops (anyone's), else 3% of his pikes; the engine fires every round, harder per part.
- Trigger: build rounds · Payoff: growing per-round fire; sacrifice events.
- Stars: 3★ first part free · 5★ spent parts are flung (hit) · 6★ one last shot with every part below half.
- Synergies: eats summons/turncoats (gerel, bekir, jorgal, other factions' summoners); feeds sacrifice-payoff kits (altantsetseg 5★) · Counterplay: short battles.
- Value: 3★ +6.0% · 6★ +6.5% · fired 100% · Status: implemented, checked

### batbayar — Batbayar Ninehorse, Courier of Nine Horses · Vharr · Uncommon
- Fantasy: rides with nine horses and changes mounts at the gallop; nobody delivers faster.
- Old: Relay: opening rally + guard.
- New: **Nine Horses** (Timer Swap) — every 2 rounds a dispatch rides out (a strike due in 4), and he swaps two timers on his side: the latest pending effect arrives next round, the soonest waits in its place. His host never tires.
- Trigger: every 2 rounds, reads his side's delay queue · Payoff: big late effects (moonrise, engines, the Khan's Road) arrive early.
- Stars: 3★ an effect brought forward is stronger · 5★ each swap sends the enemy's soonest effect 2 rounds the long way · 6★ the brought-forward effect lands on the round the enemy's next timed move fires, and his host braces.
- Synergies: saran, oktay, ulagchi, oyunaa, any delay faction · Counterplay: none to swap if his side has no delays (dispatches only).
- Value: +3.2/+4.1/+2.7/+3.2/+2.7% (archers was 0) · 6★ +3.7% · Status: redesigned after audit (partner re-fire dropped), checked

### arslan — Arslan Tegin, Lion of the Steppe · Vharr · Rare
- Fantasy: named the day he faced a lion with a broken spear.
- Old: Lion's Roar: opening rally + weaken.
- New: **Lion Hunt** (Biggest Prey) — every 2 rounds he hunts their largest line, spending up to 3 marks for weight; halving it makes him roar (morale + weaken).
- Trigger: prey line halved · Payoff: line kills, roar.
- Stars: 3★ turns on the next-biggest line · 5★ after a heavy round the hunt strikes twice · 6★ every roar leaves 2 marks for each line they still field.
- Synergies: the faction's mark spender (batu, sarnai, ilkay, tumen feed him); opposite of sarnai's smallest-line game · Counterplay: balanced armies; competes with ilkay for marks.
- Value: +6.0/+7.9/+5.1/+6.5/+6.0% · 6★ +16.5% · Status: 6★ redesigned after audit (a mark producer, not a bigger spend), checked

### saran — Saran Gerel, Moonlight Volley · Vharr · Rare
- Fantasy: her archers loose only by moonlight, and rarely miss.
- Old: Moonlight Volley: round-3 burst.
- New: **Moonrise Volleys** (Night Arrows) — every round an arrow is loosed into the dark; at moonrise (every 4th round) all of them land together.
- Trigger: moonrise / hasteners · Payoff: one delayed volley that grows per round.
- Stars: 3★ moon-blind weaken per arrow · 5★ moonrise amplifies all other pending effects on her side · 6★ each arrow is aimed at their largest line in flight; moonrise falls on the most-arrowed line, half again as hard.
- Synergies: oktay/tumen hasten the moon; delays partners get amplified · Counterplay: delayFoe pushes the moon away; short fights see one moonrise.
- Value: +5.5/+7.5/+5.5/+7.0/+7.5% · 6★ +8.9% · Status: 6★ redesigned after audit, checked

### chaghan — Chaghan Longbow, Master of the Thousand · Vharr · Rare
- Fantasy: commands a thousand bows with a flag and a look.
- Old: Thousand Arrows: periodic burst.
- New: **A Thousand Bows** (Flag Signals) — any move on the field (either side) and every round his host out-kills the enemy raises a flag; at 2, a volley scaled by his archer share.
- Trigger: moves of both sides, won rounds · Payoff: volleys.
- Stars: 3★ volleys weaken · 5★ he picks the target: the line that beats his own largest line · 6★ each volley also falls on their smallest line.
- Synergies: move-spammers on either side; archer armies; sarnai (smallest line) · Counterplay: quiet battles while losing rounds.
- Value: 3★ +12.9/+13.9/+11.4/+11.4/+13.9% · 6★ +17.6% · Status: redesigned after audit (5★ target choice, 6★ second target), checked

### erdene — Erdene Goldsaddle, Princess of the Horse Fairs · Vharr · Rare
- Fantasy: owns more horses than kingdoms have people.
- Old: Horse Fair: opening rally + mend.
- New: **Horse Fair** (Remount) — every 2 rounds 30% of the line their main line beats is mounted or dismounted into the line that beats it, and charges (horses go back after the battle; with no horse trade available, archers are mounted).
- Trigger: enemy's biggest line · Payoff: mid-battle composition change + strike.
- Stars: 3★ she buys their horses: their main line loses one per two traded · 5★ any trade, with cover · 6★ fresh temporary troops of the new line.
- Synergies: line-count kits (temurek), counter-triangle play · Counterplay: balanced or siege-heavy foes.
- Value: 3★ +5.1/+3.7/+9.4/+5.1/+6.5% · 6★ +11.9% · Status: redesigned after audit (values raise: base strike, 3★ purchase), checked

### kara — Kara Blackwind, Raider of the Southern Pass · Vharr · Rare
- Fantasy: the caravans pay her tolls; the ones who don't pay more. Riders who flee only to come back.
- Old: Black Wind: opening burst.
- New: **The Wind Turns** (Feigned Flight — the faction's one False Retreat) — below 50 morale, or at a rout, her riders feign flight: a round with no blows either way while the chasers lie open, then a wheeling strike that crushes morale.
- Trigger: wavering morale or rout (needs 15%+ riders) · Payoff: rout refusal, untouchable round, big turn.
- Stars: 3★ the chase marks pursuers · 5★ outnumbered, she feigns in round 2 · 6★ a second feint.
- Synergies: morale-breakers (borte), mark spenders; partners who want time · Counterplay: smother the flight (it becomes a real retreat), infantry armies can't feign.
- Value: 3★ +7.9% · 6★ +25.2% · fired 31% (by design: fires when the battle is going wrong) · Status: implemented, checked

### dorgon — Dorgon Shieldwall, Nightguard Commander · Vharr · Rare
- Fantasy: nobody has reached the khan's tent on his watch. Several have tried.
- Old: Nightguard: guard on a heavy hit.
- New: **Several Have Tried** (Nightguard) — each enemy move adds a watch (cover); after the first try, the next enemy move is ambushed (losses + weakness).
- Trigger: enemy moves · Payoff: ambush.
- Stars: 3★ a smother/capture on his side sets the ambush · 5★ first rout refused while it waits · 6★ the ambush captures their best move.
- Synergies: vs move-heavy enemies (warlords, PvP commanders, Duskmere silencers) · Counterplay: quiet enemies.
- Value: 3★ +6.5% · 6★ +7.9% · fired 86% · Status: implemented, checked

### ilkay — Ilkay Moonbow, Hunter of the Snow Leopard · Vharr · Rare
- Fantasy: tracked a snow leopard forty days; the leopard gave up first.
- Old: Leopard's Leap: burst on a kill threshold.
- New: **Forty Days** (Tracker) — one mark every round; the first round the enemy tires (morale under 70) she spends every mark on one killing shot.
- Trigger: enemy morale < 70 · Payoff: a shot scaled by days on the trail (shakers trigger it early with fewer marks — a timing choice).
- Stars: 3★ re-arms when their morale climbs back level with hers · 5★ by round 8 the leopard gives up anyway · 6★ twin trail: 2 marks a round, each shot spends only half.
- Synergies: marks bank for arslan/temurek; borte/sorkhan bring the shot sooner · Counterplay: morale-steady enemies; spent marks deny other spenders.
- Value: 3★ +9.4/+9.9/+9.4/+9.4/+7.9% · 6★ +13.9% · Status: redesigned after audit (trigger fixed: was measuring 0; 6★ boon theft replaced), checked

### jorgal — Jorgal Ashwalker, Outcast Prince · Vharr · Rare
- Fantasy: exiled by his father; built a horde from other exiles.
- Old: Exile's Pride: opening rally + burst.
- New: **Horde of Exiles** (Turncoats) — after any enemy round losing 5%+, a band of theirs rides with him for 3 rounds, then deserts (gone for both).
- Trigger: heavy enemy rounds · Payoff: turncoats that permanently leave.
- Stars: 3★ departing exiles mark 2 · 5★ below half, a double band · 6★ any ally's turncoats desert instead of going home.
- Synergies: burst partners trigger bands; temur spends exiles; 6★ upgrades every turncoat kit in the game · Counterplay: grinding even fights.
- Value: 3★ +12.4% · 6★ +19.7% · fired 100% · Status: implemented, checked

### altantsetseg — Altantsetseg Goldflower, Keeper of the Grasslands · Vharr · Rare
- Fantasy: the grass blooms gold wherever she walks.
- Old: Golden Grass: mend when low.
- New: **Golden Grass** (Bloom) — every 20% of both hosts fallen, the grass blooms: cover, morale, a few of hers rise.
- Trigger: combined casualties (both sides) · Payoff: periodic bloom.
- Stars: 3★ blooms expose the enemy · 5★ her side's sacrifices count double · 6★ third bloom raises a field.
- Synergies: bloody fights, sacrificers (temur); the only kit that counts the enemy's dead too · Counterplay: low-casualty fights.
- Value: 3★ +12.9% · 6★ +22.4% · fired 100% · Status: implemented, checked

### khulan — Khulan Tengerin, Sky Rider · Vharr · Epic
- Fantasy: the sky itself rides with her.
- Old: Sky Rider's Descent: opening burst.
- New: **Open Sky** (Withdraw & Stoop) — half her riders leave the field for 2 rounds (untouched, not striking), then stoop onto the enemy archers.
- Trigger: opening · Payoff: dodge the opening exchange, then a big line-targeted hit + expose.
- Stars: 3★ seen from above: the stoop falls on their largest line and marks it 3 · 5★ each ally move while aloft adds to the stoop · 6★ unstoppable stoop, cleanses her host.
- Synergies: vs ambush/opening-heavy foes; partners that act a lot while she's away · Counterplay: archerless enemies lose less; her side is thin for 2 rounds.
- Value: +4.1/+4.1/+3.2/+3.2/+4.1% · 6★ +9.4% · Status: 3★ redesigned after audit (target choice), checked (uses engine K.withdraw/K.recall)

### oktay — Oktay Bozkurt, Grey Wolf Engineer · Vharr · Epic
- Fantasy: moves engines across the steppe faster than armies march.
- Old: Grey Wolf Engines: periodic burst.
- New: **Grey Wolf Pace** (Hastener) — engines roll out every 2 rounds (due in 3); each round his side wins hastens every pending effect on his side, partner's included.
- Trigger: won rounds · Payoff: delayed hits arriving early.
- Stars: 3★ landing engines hasten the rest · 5★ landing engines delay the enemy's pending · 6★ with 3 pending, all land at once amplified.
- Synergies: the faction's delay engine (saran, oyunaa, ulagchi, any faction's delay kits) · Counterplay: lose rounds and nothing speeds up.
- Value: 3★ +6.5% · 6★ +7.5% · fired 100% · Status: implemented, checked

### yesun — Yesün Stormbanner, Banner Lord of the Hundred Clans · Vharr · Epic
- Fantasy: a hundred clans under his banner; he remembers all their quarrels.
- Old: Hundred Banners: opening rally + guard.
- New: **Hundred Banners** (Banner Lord) — each new kind of ally move raises a banner; the same move twice in a row starts a quarrel and costs one. every 2nd banner the clans rally, every 4th they charge.
- Trigger: move variety · Payoff: rally, charge.
- Stars: 3★ enemy repeats give him banners · 5★ quarrels cost nothing and cover · 6★ at 6 banners every opener fires again.
- Synergies: rewards diverse partners and talent builds; anti-synergy with one-move spammers · Counterplay: silence breaks the variety.
- Value: +2.3/+2.3/+2.3/+2.3/+3.2% · 6★ +2.3% · Status: tuned after audit (payoffs repeat every 2 banners: rally, then charge), checked

### odval — Odval Ironwrist, Undefeated Wrestler · Vharr · Epic
- Fantasy: no man has beaten her; many have bet their horses on it.
- Old: Wrestler's Throw: opening burst.
- New: **Undefeated** (Pin) — opening duel; win and their strongest move is captive while her grip holds (15% slip chance per round); lose and her host is shaken.
- Trigger: opening duel · Payoff: a long capture.
- Stars: 3★ winning takes their best boon · 5★ thrown once, she challenges again · 6★ when the pin ends, a throw scaled by rounds pinned.
- Synergies: nergui 5★ (capture fires rivets), dorgon; vs warlords/cities with one key move · Counterplay: strong enemy champions; slip luck.
- Value: +9.9/+12.4/+7.9/+3.7/+9.4% · 6★ +15.5% · Status: tuned after audit (fairer bout, smaller penalty, the pin shakes them each round), checked

### arigh — Arigh Frostmane, Winter Khan · Vharr · Epic
- Fantasy: only fights in winter, and has never lost one.
- Old: Winter Campaign: opening guard + rally.
- New: **Frozen Rivers** (Season) — from round 3 (form: Winter Khan) the troop counters run backwards for both sides: riders beat pikes, archers beat riders, pikes beat archers. The first winter round their largest line goes through the ice.
- Trigger: round 3 · Payoff: a rule change that rewards a winter-built army (rider-heavy against pikes, etc.).
- Stars: 3★ in winter his host's morale never falls below 30 · 5★ early frost after a won round · 6★ he thaws the rivers on any round the reversal would favour them.
- Synergies: erdene (re-mount into the winter counter), composition-builders; anti-synergy with type-counter talents · Counterplay: mixed enemy armies blunt it; win before round 3.
- Value: +3.7/+2.3/+3.7/+3.2/+3.2% · 6★ +5.5% (approximate per-type reversal applied in the hit hook) · Status: redesigned after audit (§1 O and §2: louhi keeps the attrition winter), checked

### sechen — Sechen Silkhand, Regent of the Golden Tent · Vharr · Epic
- Fantasy: ran the Dominion for five years while the khans argued.
- Old: Regent's Council: opening rally + mend.
- New: **Regent's Seal** (Continuance) — she opens with an order of her own; every boon on her side and every hex on the enemy that runs out is sealed for 2 more rounds, and an enemy attack boon that ends is sealed against them as weakness.
- Trigger: boons/hexes expiring · Payoff: duration.
- Stars: 3★ each sealed order steadies her host · 5★ each sealed order takes a toll of the enemy host · 6★ below half, every boon of the battle returns at a third.
- Synergies: boon- and hex-heavy partners of any faction; long fights · Counterplay: cleansers; burst-only sides give her little to seal.
- Value: +7.5/+7.9/+7.0/+7.9/+6.0% · 6★ +12.4% · Status: tuned after audit (opening order, ledger in base, new 3★/5★ replacing "longer"/"again"), checked

### tumen — Tumen Swiftarrow, The Fourth Hound · Vharr · Epic
- Fantasy: one of the khan's four hounds; the fast one, with the best nose.
- Old: Hound's Volley: opening burst.
- New: **Scent-Carrier** (Strike Counter) — strikes by his side (kit strikes, ability bursts) and heavy enemy rounds lay scent on their most-hurt line; at 3 scent he runs that line down. When a line is finished, its scent carries, doubled, to their freshest line.
- Trigger: ally strikes · Payoff: line run-downs that chain.
- Stars: 3★ marks per scent spent · 5★ finishing a line runs on at once into the next · 6★ his partner's strikes lay double scent.
- Synergies: one of the roster's strike consumers (§5): burst partners of any faction · Counterplay: quiet, grinding fights.
- Value: +8.9/+4.1/+4.6/+8.9/+10.4% · 6★ +11.4% · Status: redesigned after audit (thurstan keeps run-down-the-stragglers), checked

### sorkhan — Sorkhan Ironforge, Siege Master of the Dominion · Vharr · Epic
- Fantasy: took thirty-one cities; thirty surrendered at the sight of his engines.
- Old: Dominion Battery: round-2 burst.
- New: **Thirty Surrendered** (Line Surrender) — any enemy line worn below 30% of its start may lay down its arms (likelier as their morale falls, and with more of his host on engines); the men who yield rebuild his wrecked engines.
- Trigger: broken enemy lines · Payoff: a line removed + his siege line restored.
- Stars: 3★ a yielding city line opens a gate (exposed 3 rounds) · 5★ rebuilt engines shake the enemy · 6★ after two lines yield, a host down to one line surrenders whole (the battle ends).
- Synergies: sarnai and line-hunters bring lines under 30%; morale shakers raise the odds; siege armies · Counterplay: keep lines above 30% or keep morale high.
- Value: +3.2/+3.2/+2.7/+2.7/+4.1% · 6★ +2.7% (6★ value is low in the standard test because fights rarely reach one line) · Status: redesigned after audit (inti keeps the show-of-force fork), checked

### temurek — Temürek Steppefire, Khan of Ten Thousand · Vharr · Legendary
- Fantasy: united the clans in a single summer of fire.
- Old: Ten Thousand Riders: round-1 burst.
- New: **The Closing Ring** (Encirclement) — the ring grows by his troop-line count each round; at 10 it closes (form): every round inside, losses and morale, and they lie open.
- Trigger: lines fielded · Payoff: per-round encirclement damage.
- Stars: 3★ Steppefire behind them, 3 times · 5★ marks close and tighten the ring · 6★ four lines: closes at once, the clans ride in.
- Synergies: rewards four-line armies; marks producers; erdene's remounts keep lines alive; sarnai is the enemy-side mirror · Counterplay: kill a whole line to slow the ring.
- Value: 3★ +12.4% · 6★ +32.2% · fired 72% · Status: implemented, checked (6★ slightly above the +30% guide — keep watching)

### tengri — Tengri Skyborn, Voice of the Eternal Sky · Vharr · Legendary
- Fantasy: when the sky speaks, he translates — and what he translates is yours now. (A person, not a deity.)
- Old: The Sky Answers: opening weaken + burst.
- New: **The Sky Translates** (Ability Theft) — each enemy move he hears the first time fires for his side next round.
- Trigger: enemy moves · Payoff: their own moves, turned around.
- Stars: 3★ every third translation smothers their next move · 5★ learned moves come back every time they're used · 6★ below half, everything learned at once, twice as loud.
- Synergies: vs move-heavy enemies; feeds nergui 5★ and dorgon via smothers; move counters on his side · Counterplay: quiet enemies; his copies arrive a round late.
- Value: 3★ +6.5% · 6★ +19.2% · fired 100% · Status: implemented, checked

### ulagchi — Ulagchi Thousand-Road, The Khan's Road · Vharr · Legendary
- Fantasy: built the relay road that crosses the Dominion in nine days.
- Old: Ten Thousand Hooves: opening rally + burst.
- New: **The Khan's Road** (Relay Road) — a message leaves at the opening, 4 posts out; each round his host holds its own it passes a post; on arrival every move his side has made arrives again, louder.
- Trigger: holding rounds · Payoff: a replay of the battle's moves.
- Stars: 3★ posts cheer · 5★ arrival sends the enemy's pending back 3 · 6★ a second message.
- Synergies: move-rich partners; opening bursts; oktay · Counterplay: win the rounds and the rider stalls.
- Value: 3★ +3.2/+3.7/+3.7/+4.6/+7.0% · 6★ +17.0% · Status: tuned after audit (replayed ordinary moves at double strength), checked

### asena — Asena Wolfmother, Mother of the Grey Wolf Clans · Vharr · Legendary
- Fantasy: every grey wolf clan traces its line to her; she raised half of them.
- Old: The Wolf Mother's Call: opening rally + mend.
- New: **The Wolf Mother** (Growing Clans) — a clan at the opening, a bigger one every 2 rounds (6 rounds each); below half, every clan howls: a strike scaled by all temporary troops on her side, and her fallen rise.
- Trigger: below half · Payoff: the Howl.
- Stars: 3★ arriving clans mark · 5★ the Howl again below a quarter · 6★ from the Howl on, a clan every round.
- Synergies: any summoner/turncoat kit fuels the Howl (gerel, bekir, jorgal); temur eats clans (anti-synergy) · Counterplay: wide damage on summons; winning before half.
- Value: 3★ +8.9% · 6★ +21.3% · fired 100% · Status: implemented, checked

---

## Summary
36 designed, 36 implemented, 36 checked clean (`problems: []`).
3★ values (first pass): range +1.4% … +12.9%, median ≈ +6.5%. 6★: +4.6% … +32.2%, median ≈ +14%.
Audit round: bekir, gerel, chaghan, erdene, ilkay redesigned; ulagchi tuned (values.js n=30, leader, partner Cian's kit off).
Second audit round: batu, orkhan, batbayar, arigh, tumen, sorkhan redesigned; yesun, odval, sechen tuned; saran 6★, arslan 6★, khulan 3★, sechen 3★/5★ replaced. Every changed kit measures ≥ +2% against every foe at 3★.

## Engine requests
- `K.convert(fromLine, toLine, frac)` with automatic undo at battle end (written in-kit for erdene; touches B.me and must keep a1 ≤ a0).
- Spending a temporary pool as a sacrifice (gerel 5★ edits pools, `B.fallen` and emits `sacrifice` itself).
- Orkhan writes enemy troop counts to undo regrowth on salted lines and adds to `B.slain` at 5★; batbayar writes `at` on his side's pending entries to swap them; arigh rescales kills per troop type to approximate reversed counters (a real `K.invertCounters()` would be exact); sorkhan restores his siege troops directly.
- `K.spendTemp(n)` — spend temporary troops (pools) as a cost (in-kit for temur; edits pools).
- `K.extend(boon, v, dur)` / tagging renewals so continuance kits don't loop (sechen tags `cont` on pushed buffs).
- A verb to make turncoat pools desert instead of returning (jorgal 6★ sets `p.home = false` on own pools).
- tools/kitcheck.js: when the kit id is in `PARTNERS` (batu), the loop `continue`s without advancing `battles`, so only 1 battle runs.
- Summons logged "fade" once per troop type (seen before the engine update; now grouped).
