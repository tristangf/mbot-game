# Ilse's mBot Robotics Clubhouse 🤖✨

A custom Chromebook learning app for **Ilse** and her **Makeblock mBot v1**, starring her Clubhouse toy friends **Chicky 🐥**, **Enid 🐱**, **Octy 🐙**, and **Lamby 🐑**.

## ✨ What's Inside

1. **6 Progressive Learning Worlds (30 Story & Music Quests + Daily Challenge)**
   - **World 1 — Chicky's Light & Disco Studio**: Left/Right RGB LED mixing, rescue sirens, Grand Prix traffic-light countdowns, 4-note melodies & choreography (*Sequencing & Timing*).
   - **World 2 — Octy & Chicky's Robot Music Band 🎹**: Colour-coded tap-to-add sheet music for *Lamby's Little Lamb*, *Twinkle Twinkle Starlight*, *Brother Chicky Musical Loops (`Repeat 2`)*, *Ice-Cream Van Delivery*, and *Ode to Joy Marching Band* (*Melodies, Rhythm & Musical Loops*).
   - **World 3 — Enid's Precision Pilot Track**: Parcel delivery, `Repeat 4` Year 3 geometry squares, `Repeat 3` musical bell triangles, slaloms & reverse-beeping lorry parking (*Loops & Spatial Maths*).
   - **World 4 — Octy's Super Senses Lab**: Ultrasonic sonar gentle braking (`Drive Until Friend Near`), automatic dark-room lullabies, bright-room sunrise bugle calls, hands-free **Ultrasonic Theremin Music Box** & watchdog alerts (*Sensors & `If` Conditionals*).
   - **World 5 — Lamby's Smart Rescue Rangers**: Black-tape cliff brakes, musical bumper-car rings, birthday cake deliveries & autonomous turn-and-scan rescues (*Line Follower + Multi-Sensor Loops*).
   - **World 6 — All-Friends Grand Concert Stage**: Hands-free Jedi Force-Hand trick, family Musical Freeze-Tag party game, Singing Night Lighthouse, 4-corner rainbow symphonies & Grand Robot Concert.
2. **2D Interactive Virtual mBot Rug**: Test every program on screen first—drag Chicky, Enid, Octy, and Lamby into the ultrasonic beam, toggle **Day/Night Room**, and add **Black Floor Tape**!
3. **Live Drive Cockpit, Piano-to-Blocks Song Recorder, Jukebox & Stopwatch**: Drive with touch buttons or Chromebook Arrow/WASD keys, hit **Record My Song** on the 11-note Rainbow Buzzer Piano to convert melodies straight into coding blocks, play 6 full LED-synced Jukebox tunes, and time living-room slalom laps.
4. **Living-Room Floor Challenge Cards**: 6 hands-on family robotics games using cardboard tunnels, paper-cup bowling, painter's tape mazes, and her plushies!
5. **Interactive Robot Pet Mode**: Animated robot pet face on screen paired live with real mBot sensors (pet its ultrasonic nose to make it giggle & wiggle, or dim the room lights for a purple bedtime lullaby!).
6. **Ilse's Robotics Sticker Book & Hat Wardrobe**: Unlock 12 Clubhouse stickers (with UK English Read-Aloud cheers!) and dress up mBot with bows, crowns, DJ headphones, rockstar stars, and space helmets.

---

## 💻 How to Put It on Ilse's Chromebook

> **Note:** Chrome's **Web Bluetooth** and **Web Serial (USB)** APIs require either **`https://`** (such as GitHub Pages) or **`http://localhost`**. Hosting on GitHub Pages (just like `ilse-maths-clubhouse`) is the easiest way for her Chromebook!

### Option A: Free GitHub Pages (Recommended — 1-Click Chromebook App Icon!)
1. Build the production static folder (already built in `dist/`):
   ```bash
   npm run build
   ```
2. Push the contents of `dist/` to a GitHub repository (e.g. `ilse-mbot-clubhouse`) and enable **Settings → Pages**.
3. Open the `https://<your-username>.github.io/<repo>/` URL in Chrome on Ilse's Chromebook.
4. Click the **Install App** icon in Chrome's address bar so **Ilse's mBot** sits right on her Chromebook shelf!

### Option B: Run Locally
```bash
npm install
npm run dev
```

---

## 🔌 Connecting Makeblock mBot v1 (USB Cable & Bluetooth)

- **Wireless Bluetooth**: Switch mBot's power switch **ON** (the blue LED on the Bluetooth module will blink). In the app, click **Connect mBot → Wireless Bluetooth**, and select **`Makeblock_LE`** or **`mBot`**.
- **USB Cable**: Plug mBot into the Chromebook USB port, switch mBot's power switch **ON** (USB powers the brain, battery switch powers the wheel motors!), click **Connect mBot → USB Cable**, and pick **`USB2.0-Serial`**.
- **Wheel Direction Fix**: If mBot spins or backs up when pressing Forward (common if M1/M2 motor plugs were swapped during assembly), open **Connect mBot → Parent Corner** and tick **Swap M1/M2 Ports** or **Flip Left/Right Wheel**.
- **Makeblock Online Firmware Tip**: Live USB & Bluetooth control uses Makeblock's standard **Online Firmware** (`06.01.107+`). If an uploaded standalone Arduino/mBlock program previously overwrote the factory firmware, open `https://ide.mblock.cc` once with the USB cable, click **Connect → Setting → Update Firmware (Online Firmware)**, and live Bluetooth & USB control in Ilse's app will work permanently!
