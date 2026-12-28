# What was tested

The complete test ran on 28 December 2026, the other tests further down on 27 and 28 December 2026: all on emulated boards (QEMU 11.2.0, with our additions in `tools/`), on one Linux computer. **Nothing has run on a real Raspberry Pi.**

`./prove` starts emulated Raspberry Pis with a card, and a test computer with a VNC server, and tries everything below by itself: **140 of 141 were right in one run**, in 1195 seconds.
The other one wants five more starts of a card to take less than 15 s each. They took 16.1, 17.0, 24.3, 22.1, 14.7 s, because the computer had about four times as much to do as it has processors:
a little later, just as busy, the card of v2026.12.28.1 was as slow (18.1 to 27.6 s, and this one beside it 17.0 to 26.4 s). A few minutes before that run, with less to do, this part was right with the same card
(9.2 to 12.3 s, and that of v2026.12.28.1 beside it 8.7 to 11.7 s). Those lines stand below.
The card is that of [v2026.12.28.2](https://github.com/Soul-Brews-Studio/rpi-vnc-openwrt/releases/tag/v2026.12.28.2) itself (commit `1c5dcba`, SHA-256 of the image `248245a247608b300a8026a9cc0d2cbf2749f21b09318751eebe4299ddec4715`).

"0 of 921600 pixels differ" compares the picture on the Pi's monitor with the screen of the test computer. Times are those of the emulator, with several Pis at the same time; a real Pi has other ones,
and its firmware needs some seconds more before Linux starts.

## First start and five more

- image as built, nothing typed, first start of the card: remote picture 16.3 s on the clock of the Pi (17.5 s with starting QEMU); 0 of 921600 pixels differ
- five more starts: the remote picture after 12.3, 10.3, 10.1, 9.9, 9.2 s
- the remote picture changes: 0 of 921600 pixels differ

## Nothing but our own pictures on the monitor

- the first start of the card: 250 looks at the monitor: black from 0.3 s on, the kitten from 7.7 s on, the desktop from 20.7 s on, the picture of the server from 28.8 s on; never anything else
- the next one: 232 looks at the monitor: black from 0.1 s on, the kitten from 10.1 s on, the desktop from 23.7 s on, the picture of the server from 28.7 s on; never anything else
- Linux writes its messages to the serial port only
- 0 programs have the console of the monitor and the keyboard open: nobody can log in there

## Nobody gets in

- before the knocking: remote picture 21.9 s on the clock of the Pi (23.2 s with starting QEMU); 0 of 921600 pixels differ
- the test computer knocks at every door of 10.0.2.43: 65535 TCP ports: 0 open, 0 without an answer, 65535 closed
- programs on the Pi that wait for somebody: 0 tcp, 0 udp, 0 udplite, 0 raw, 0 packet
- it passes nothing on from one network to another
- IPv6 is off

## The plug is pulled during the start

- the plug is pulled 0.3, 0.8, 1.2, 1.6, 2, 2.5, 3, 3.5, 4, 5, 6 and 8 s after the first starts of a new card: no byte on it has changed
- the same card after that: remote picture 22.4 s on the clock of the Pi (24.1 s with starting QEMU); 0 of 921600 pixels differ
- and after a start with a picture: no byte has changed

## Passwords, view only, a fixed address

- fixed address, fixed server, VNC password, view only: remote picture 12.2 s on the clock of the Pi (13.6 s with starting QEMU); 0 of 921600 pixels differ
- the Pi has the fixed address 10.0.2.77
- view\_only = yes: typed "abc", moved the pointer, clicked and turned the wheel on the Pi, the server got: nothing
- Ctrl+Alt+S shows CPU, RAM and network, also with view\_only: 35200 of 921600 pixels differ, the most by 255 of 255, in the area (996, 40, 1264, 172); pressed again: 0 of 921600 pixels differ
- 12 s of the desktop, which moves: 69140 KB of memory before, 64140 KB after
- the screen says why there is no picture: "The server does not accept the password in vnc.txt"
- a wrong password: "The server does not accept the password in vnc.txt. It says: Authentication failed", and in 12 s it was tried 1 time
- no password: "The server wants a password; put it into vnc.txt"
- a server that gets the password and never answers (the password is not blamed), then a good one: picture back after 2.4 s; 0 of 921600 pixels differ
- the account of a Mac: user name and password, encrypted on the way: remote picture 10.2 s on the clock of the Pi (11.3 s with starting QEMU); 0 of 921600 pixels differ
- says the server: b'RFB 003.008\n': let in: user 'anna', password of 21 characters
- typed "Hello pi-7" on the Pi, the server got: Shift\_L h e l l o space p i minus 7
- a wrong account: "The server does not accept the password in vnc.txt. It says: Authentication failed"

## The server is not there, goes, hangs

- the screen says why there is no picture: "no VNC server runs on it"
- server not there when the Pi starts, comes later: picture back after 2.7 s; 0 of 921600 pixels differ
- the server goes: the monitor has its last picture, then the whole desktop, never a mixture: 195 looks at the screen in 4 s, 0 of them without the message
- the screen says why there is no picture: "no VNC server runs on it"
- server down for 6 s: picture back after 2.0 s; 0 of 921600 pixels differ
- server restarts at once: picture back after 2.7 s; 0 of 921600 pixels differ
- the screen says why there is no picture: "The server stopped answering"
- server hangs, and goes on later: picture back after 1.1 s; 0 of 921600 pixels differ
- a server hangs up in the middle of every first picture, nothing blinks: 382 looks at the screen in 8 s, 0 of them without the message

## Keyboard, mouse, tablet

- keyboard and tablet: remote picture 21.2 s on the clock of the Pi (22.7 s with starting QEMU); 0 of 921600 pixels differ
- typed "Hello pi-7" on the Pi, the server got: Shift\_L h e l l o space p i minus 7
- keyboard = us,th: the key A gives a, and after Alt+Shift: Alt\_L Thai\_fofan
- tablet: left, right and wheel up; the server got the buttons 1 3 4
- tablet in the last corner of the monitor, 1279 719: the server's pointer is at 1279 719
- keyboard pulled out while X is down: the server got x x down, x up; the log: input: QEMU QEMU USB Keyboard is gone
- keyboard put back: typed "back", the server got: b a c k
- mouse in the tablet's place, 300 to the left and 100 up, left and wheel down: the pointer is at 979 619, buttons 1 5
- a hub is pulled out with the keyboard in it: the program goes on (1 start), and a keyboard at the Pi types: h u b
- pulled out and put back 10 times: 69504 KB of memory before, 69324 KB after; then it types b a c k
- Ctrl+Alt+Del is for the other computer, and this one goes on: it got Control\_L Alt\_L Delete

## Mistakes in vnc.txt

- the screen says why there is no picture: "there is no setting "prot""
- the screen says why there is no picture: "There is no vnc.txt on the SD card"

## Sizes of screens and monitors

- a remote screen of 1920x1080 is shown as 1280x720 on the 1280x720 monitor; 0 of 921600 pixels differ by more than 2 of 255
- a remote screen of 800x600 is shown as 960x720 on the 1280x720 monitor; 0 of 921600 pixels differ by more than 2 of 255
- a remote screen of 1280x721 is shown as 1278x720 on the 1280x720 monitor; 0 of 921600 pixels differ by more than 2 of 255
- a remote screen of 3840x2160 in one large piece, as a Mac sends it, is shown as 1280x720; 0 of 921600 pixels differ by more than 2 of 255
- the remote screen becomes smaller while it is shown: 0 of 921600 pixels differ; the connection broke 0 times
- a monitor of 1920x1080: remote picture 18.6 s on the clock of the Pi (20.1 s with starting QEMU); 0 of 2073600 pixels differ
- the program found out by itself: monitor: 1920x1080
- a monitor of 1024x768: remote picture 16.0 s on the clock of the Pi (17.3 s with starting QEMU); 0 of 786432 pixels differ
- the program found out by itself: monitor: 1024x768

## The viewer hangs, Linux fails

- before it hangs: remote picture 22.7 s on the clock of the Pi (24.1 s with starting QEMU); 0 of 921600 pixels differ
- the viewer hangs: it is started again after 18 s, picture back 3.3 s later; 0 of 921600 pixels differ
- the viewer is killed: picture back after 4.9 s; 0 of 921600 pixels differ
- it is killed together with the program that looks after it: picture back after 4.8 s; 0 of 921600 pixels differ
- Linux stops with an error (panic), and the Pi starts again by itself: picture back after 23.7 s; 0 of 921600 pixels differ

## The network cable

- the screen says why there is no picture: "Plug a cable into the Ethernet port"
- no cable when the Pi starts, plugged in later: picture back after 7.0 s; 0 of 921600 pixels differ
- the screen says why there is no picture: "Plug a cable into the Ethernet port"
- cable pulled out and put back: picture back after 2.9 s; 0 of 921600 pixels differ
- the screen says why there is no picture: "The server stopped answering"
- network dead somewhere on the way, the Pi's own cable still in: picture back after 1.0 s; 0 of 921600 pixels differ
- the cable goes into another network while the server is off, the server comes later: picture back after 0.8 s; 0 of 921600 pixels differ
- its addresses were 10.0.2.43 and 10.0.2.60, and the program started 1 time
- a name server that nobody can reach: "There is no computer with this name"

## 60 connections, one after the other

- before many connections: remote picture 15.9 s on the clock of the Pi (17.1 s with starting QEMU); 0 of 921600 pixels differ
- memory of the viewer: 19804 KB after 20 connections that the server ends, 19816 KB after 60
- memory, with all of Linux: 65072 KB after 20 connections, 64924 KB after 40, 65420 KB after 60
- after 60 connections that the server ends: picture back after 1.4 s; 0 of 921600 pixels differ

## Finding the server

- server found by the name it announces (find test picture): remote picture 19.4 s on the clock of the Pi (20.7 s with starting QEMU); 0 of 921600 pixels differ
- server by its name on the local network (test-computer.local): remote picture 16.3 s on the clock of the Pi (17.7 s with starting QEMU); 0 of 921600 pixels differ
- server by its name in the DNS (computer.example): remote picture 19.9 s on the clock of the Pi (21.3 s with starting QEMU); 0 of 921600 pixels differ
- the short name, without .local (test-computer): remote picture 17.4 s on the clock of the Pi (18.5 s with starting QEMU); 0 of 921600 pixels differ
- another name is announced: "There is "Test picture", but not "anna""
- no such name: nobody.local:5900: There is no computer with this name

## Servers that mean harm

- before the hostile servers: remote picture 14.3 s on the clock of the Pi (15.1 s with starting QEMU); 0 of 921600 pixels differ
- a hostile server is refused, and the program goes on. It said: the server closed the connection; Its screen has no size (0x0); Its screen is too large (65535x65535); It draws outside of its screen (64x64 at 60,60 of 64x64); It sends a kind of picture that we did not ask for (15); Its picture is damaged; Its picture is longer than it can be; the size of its screen changes without end
- a server that floods the Pi and never listens, 8 times, then a good one again: picture back after 2.6 s; 0 of 921600 pixels differ
- memory: 74484 KB before all of them, 68836 KB after

## Wi-Fi

- vnc.txt as it comes: "Fill in wifi, wifi\_password and wifi\_country"
- no network has this name: "Its name in vnc.txt has to be exact"
- a network with this name is switched on: picture back after 10.9 s; 0 of 921600 pixels differ
- the network is switched off while the picture is shown: "The Wi-Fi network is not there"
- it is switched on again: picture back after 11.8 s; 0 of 921600 pixels differ
- the screen says why there is no picture: "The usual reason is a wrong password"
- a wrong password: the network says "idle; wrong password: message 2 of the handshake is signed with another key; -"
- the network gets that password: picture back after 18.7 s; 0 of 921600 pixels differ
- the password is not in the log
- a network of this name without a password: "This Wi-Fi network has no WPA2"
- it never joins an open network; the network says "idle; -; -"
- a network that hides its name: remote picture 43.4 s on the clock of the Pi (44.3 s with starting QEMU); 0 of 921600 pixels differ
- a country that is none: "there are no radio rules for wifi\_country = UK. Great Britain is GB"
- the network changes its keys every 4 s, for 25 s: 1 picture, then the server's picture changes: 0 of 921600 pixels differ; typed, the server got: Shift\_L h e l l o space p i minus 7
- the chip does not answer: "The Wi-Fi chip does not answer"

## The same card in a Raspberry Pi 3 Model A+

- the same card in a Raspberry Pi 3 Model A+, over its Wi-Fi: remote picture 21.2 s on the clock of the Pi (21.9 s with starting QEMU); 0 of 921600 pixels differ
- rpi-vnc-openwrt on a Raspberry Pi 3 Model A Plus Rev 1.0
- typed "Hello pi-7" on the Pi, the server got: Shift\_L h e l l o space p i minus 7
- tablet in the last corner of the monitor, 1279 719: the server's pointer is at 1279 719
- programs on the Pi that wait for somebody: 0 tcp, 0 udp, 0 udplite, 0 raw, 0 packet
- three more starts: the remote picture after 46.1, 32.9, 20.7 s

## The same card in a Raspberry Pi 3 Model B

- the same card starts in a Raspberry Pi 3 Model B. QEMU does not have its network port, and the screen says so: "This Pi has no Ethernet port that works"
- its drivers for USB are there: hub lan78xx smsc95xx uas usb usb-storage usbfs usbhid

## The desktop

- the first seconds: the kitten in ink on white
- desktop = yes, connected: "Its picture is ready"
- the desktop stays: the remote screen does not come by itself
- a click on "Cable" in the dock: its window is in front
- a click on "Address" in the dock: its window is in front
- a click on "Server" in the dock: its window is in front
- a click on "Picture" in the dock: its window is in front
- the kitten opens the menu, "About Cat Lab OS" its window
- its red button closes it
- a click on "Show it": the remote screen is there, 1 connection; 0 of 921600 pixels differ
- typed there, the server got: Shift\_L h e l l o space p i minus 7
- Ctrl+Alt+D brings the desktop back, with its windows; typed and clicked there, the server got: nothing
- a click on the server in the list: the remote screen is there, 1 connection; 0 of 921600 pixels differ
- only the keyboard, Tab and Enter: the remote screen is there, 1 connection; 0 of 921600 pixels differ
- a USB mouse drags the window 200 to the right and 60 up; then it stays there
- the mouse clicks on "Cable" in the dock: its window is in front
- the network goes: the desktop stays and says so
- the network is back: connected again, and the desktop is still there, as somebody was using it
- desktop and remote screen of 1920x1080: 114600 KB of 1867 MB in use, 109840 KB after going there and back 5 times

## Hands that are quicker than the screen, and a server that goes

- a double-click on "Show it": the remote screen is there, and that computer got: nothing
- a click and a key after that, it got: RawButtonPress RawKeyPress
- Enter twice, and the second one stays down: that computer got: nothing
- the server is gone for a while when somebody works there: a click on the list of servers and keys at that moment choose nothing, and its screen comes back by itself
- a server that somebody clicked on goes, and another computer takes its name: that one was asked for its picture 0 times
- the right one is there again: picture back after 2.0 s; 0 of 921600 pixels differ

## The same on the Raspberry Pi 3 Model A+

- a double-click on "Show it": the remote screen is there, and that computer got: nothing
- a click and a key after that, it got: RawButtonPress RawKeyPress
- Enter twice, and the second one stays down: that computer got: nothing
- the server is gone for a while when somebody works there: a click on the list of servers and keys at that moment choose nothing, and its screen comes back by itself
- a server that somebody clicked on goes, and another computer takes its name: that one was asked for its picture 0 times
- the right one is there again: picture back after 3.8 s; 0 of 921600 pixels differ

## By other tests

- `src/linux/test/try.py`: our program against a played Linux: screens of 16 and 32 bits, with red first or last, turned by 90, 180 and 270 degrees; keyboards and mice that come and go, a tablet, a finger on a touch screen; settings that are wrong; clicks in the first half second. 71 of 71 are right.
- A display of 720x1280 whose driver comes 28 seconds late (as the Touch Display 2 may do): the picture is there, 0 pixels differ.
- The drivers of both official touch displays load in the kernel of the card.
- The fault of the Raspberry Pi 3's processor (erratum 843419): `tools/a53.py` finds no place for it any more, neither in the files of the card nor in the memory of the running, emulated 3 Model A+.
- The page in a browser: `web/build test`, in Chrome on a desktop computer. A second click on "Show it" does not reach the demo computer, and a letter that is typed 0.6 s after its picture came is not lost.
- The same commit and the same packages, built in two folders, one of them a fresh clone, and once with 2 processors in place of 16: the same card, byte by byte. All on one computer. Up to v2026.12.28 it was another one: four drivers had a build id that depends on the folder.
- The page when a download breaks off, gets no answer or falls silent, and when the server says neither size nor end, or gives one file two dates: `web/build test broken`. It goes on where it was. When a file is gone, it says which one.
- The page on GitHub through a line that breaks after 9 MB: it goes on, the desktop is there after 6.9 s. The page through a line that is gone for 8 seconds in the middle: 25.4 s.

## On a computer that has no time

On 27 December 2026 the complete test ran twice on the card of v2026.12.27 while the computer was overloaded (a load of 45 to 57 on 16 threads): 126 of 128 both times. Three cases failed.
Two were faults of the test and are repaired: it pulled out the tablet before the slow Pi had read its position, and it gave all its floods together one minute. The third is the time of a start,
at most 15 seconds: that one needs a computer that is not busy. The system on the card of today is the same but for our program, and for the build ids of four drivers, which are gone.

## Not tested

- Anything on a real Raspberry Pi: its firmware with this card, HDMI, speed, heat, days of use.
- A 3 Model B+: QEMU has none. A 3 Model B has only started, because its network port is not in QEMU.
- The official touch displays: QEMU has no DSI socket.
- The Wi-Fi chip of a real Pi. The one here is played by our own addition to QEMU, for the 3 Model A+.
- A real Mac. The test computer plays the login of one.
