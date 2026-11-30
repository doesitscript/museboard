# Muse Lab Guide for SDK Users V1.7

Original PDF (public share only): [Muse Lab Guide for SDK Users V1.7.pdf](<smb://HOM-LAB-HVH-01/public/apps/muse-sdk/docs/from-drive/MuseLab/Muse%20Lab%20Guide%20for%20SDK%20Users%20V1.7.pdf>)

[Re-download original PDF](https://drive.google.com/uc?id=1t5qbKKiqJ-dNGReoz8T5peom6J2lU_3B).

Converted on 2026-11-21. Images and diagrams are stored in `media/Muse-Lab-Guide-for-SDK-Users-V1.7/`.

<!-- PDF page 1 -->

#### V1.7 May 8 2026

## Table of Contents

Table of Contents
1) Install Muse Lab
2) Connect to Muse
a) OSC streaming from app
3) Visualize Data
a) Single graph
b) Graph adjustments
c) Spectrum Graph
d) Multiple Graphs
e) Save Configuration
4) Example EEG data
5) Markers
6) DSP settings


# Muse Lab Guide

<!-- PDF page 2 -->

## 1)​ Install Muse Lab

Run the installer appropriate for your OS from the drive link provided upon your form submission
on our website.

## 2)​ Connect to Muse
### a)​OSC streaming from app

i)​Download and install the latest Muse App on the phone/tablet. Ensure your phone has

Bluetooth enabled.


ii)​Open the Muse App and connect your muse device to the Muse App by tapping on the

Bluetooth icon on the top left.


iii)​Navigate to the Me Screen, by tapping on

the icon on the bottom right.


iv)​Open Settings by tapping on

the gear icon on the top right.
Then scroll down to OSC
Output​


2



![Figure from page 2](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0002-figure-01.png>)

![Figure from page 2](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0002-figure-02.png>)

![Figure from page 2](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0002-figure-03.png>)

<!-- PDF page 3 -->

v)​Identify the IP address of the computer you

will stream too, enter this address in the IP
Address box. (example 192.168.68.1)


vi)​Identify the port you wish to stream to (ex

5001)


vii)​Enter any message prefix you want as

identifier or leave blank


viii)​Toggle the “Streaming Enabled” switch to

start streaming. Now you must open Muse
Lab and set it up to receive this stream.


ix)​In Muse Lab, go to the top drop down menu and select “OSC”. Type the value of the

UDP port that you chose earlier, then click the “Open Port” button. After opening the
port you should start to see the Incoming Messages from muse.​
**If not receiving messages in the Incoming Messages window, toggle the streaming
button off then on again​



3



![Figure from page 3](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0003-figure-01.png>)

![Figure from page 3](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0003-figure-02.png>)

<!-- PDF page 4 -->

​

x)​To ensure the signal stays on, the mobile device connected needs to stay on the active

screen and the device needs to stay awake or the connection will drop causing lost
signal on Muse Lab. To achieve this with, starting a mind meditation at this point will
keep the device open and keep streaming to Muse Lab.​
​
**Now the data is being received from muse but still no signals are displayed. We need
to add a visualizer before we can see anything. Go to the Visualize Data section of this
guide

## 3)​ Visualize Data
### a)​Single graph


Now the data is being received from muse but still no signals are displayed. We need to
add a visualizer before we can see anything.


i)​Go to the top drop down menu and

select “Visualizers


4



![Figure from page 4](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0004-figure-01.png>)

<!-- PDF page 5 -->

![Figure from page 5](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0005-figure-01.png>)

ii)​Click “New…” and select “Scrolling

Line Graph”. You may name the
graph in desired, and click Finish.


iii)​Now select a single signal from the “Signal Options” or a group of signals from “Signal

Group Options” and you should begin to see the data scrolling into view.



5



![Figure from page 5](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0005-figure-02.png>)

<!-- PDF page 6 -->

### b)​Graph adjustments

Open the Settings tab to adjust the graph.


i)​You can set Amplitude limits if you know what values to expect. You can also adjust

the amplitude (vertical) “zoom” by using the top and bottom arrows, or the time
(horizontal) “zoom” by using the left and right arrows. Make sure the graph is selected
to do this, by clicking in the empty black area of the graph so that is has a color border.


ii)​You can set the name of the graph in the “Visualizer Name” textbox.


iii)​You can also center all signals in the graph on the same axis by deselecting “Spread

Evenly” near the bottom


iv)​The default is to have the cursor pointer show the amplitude of each curve at that point

in time. This can also be deselected



6



![Figure from page 6](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0006-figure-01.png>)

<!-- PDF page 7 -->

![Figure from page 7](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0007-figure-01.png>)
### c)​ Spectrum Graph

To display frequency domain signals, you can select a spectrum graph.


​ ​


7



![Figure from page 7](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0007-figure-02.png>)

<!-- PDF page 8 -->

![Figure from page 8](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0008-figure-01.png>)

​ i) The multitaper panel allows you to configure the filtering.


1.​ Half bandwidth is the Time half-bandwidth product (TW) where
TW = ( **time** : window size (N)) * (one- **half** ) * ( **bandwidth** : spectral resolution (Δf))
= N*(1/2)*Δf​

2.​ Taper count is the number of tapers (L), typically defined as L = [2TW - 1]

​ [https://en.wikipedia.org/wiki/Multitaper](https://en.wikipedia.org/wiki/Multitaper)

### d)​Multiple Graphs


You can add another separate line graph to visualize different signals with different
amplitude settings. Simply repeat the following steps:
i)​Click “New…” and select “Scrolling Line Graph”. You may name the graph if desired,

and click Finish.


ii)​Now select a single signal from the “Signal Options” or a group of signals from “Signal

Group Options” and you should begin to see the data scrolling into view.


8

<!-- PDF page 9 -->

![Figure from page 9](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0009-figure-01.png>)
### e)​Save Configuration

Once you are happy with how things are set up, you can save the configuration.


i)​Select “Save Configuration” from the

“Configuration” menu.
ii)​Use “Load Configuration” to restore

these settings the next time you open
the application.


**The last saved configuration will be
applied automatically when you next
start the application.



9



![Figure from page 9](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0009-figure-02.png>)

<!-- PDF page 10 -->

## 4)​ Example EEG data

Here are some example signals you can expect to see


The above plot shows what good signal should look like, with some artifacts labelled for your reference.


10



![Figure from page 10](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0010-figure-01.png>)

<!-- PDF page 11 -->

![Figure from page 11](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0011-figure-01.png>)

Above: totally disconnected ear.


11

<!-- PDF page 12 -->

![Figure from page 12](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0012-figure-01.png>)

Above: an ear electrode with a poor connection, but not completely disconnected.


12

<!-- PDF page 13 -->

## 5)​ Markers

You can add markers either using OSC messages or by manually adding them on
MuseLab.
i)​From the top drop down menu, select “Markers”
ii)​Name the marker by using the OSC message or just giving it an indicative name.
iii)​You can make a marker a range pair by selecting the “Mark Range” checkbox
iv)​To manually add markers, navigate back to the “Markers” menu and click ‘Mark’ or

‘Begin’


Muse Lab will send the markers through OSC in reply to the connected application.

## 6)​ DSP settings


i)​ From the top drop down menu, select “DSP Settings.
ii)​ To add a DSP function select the “Create…” button from the Applied DSP
Function section. You can select a Filter, Normalizer or Linear Function.
Each has its own description and parameters to enter.
iii)​ For example, for a 60Hz filter, select the first option and click “Next”


13



![Figure from page 13](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0013-figure-01.png>)

<!-- PDF page 14 -->

![Figure from page 14](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0014-figure-01.png>)

**Output Coefficients:** “1.000000000000000, -0.361027305588269,



14



![Figure from page 14](<media/Muse-Lab-Guide-for-SDK-Users-V1.7/page-0014-figure-02.png>)

<details>
<summary>Complete extracted page text</summary>

````text
iv)​  You must add the input and output coefficients. For example, for a 60Hz:
                    Input Coefficients: “1.000000000000000, -0.395039441772236,
                  2.039014040138930 , -0.395039441772236, 1.000000000000000”​
                  Output Coefficients: “1.000000000000000 , -0.361027305588269,
                   1.688402551318755, -0.303106042562707, 0.706757063215189”





14
````

</details>

