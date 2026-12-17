Chapter 1: Introduction
0:000 secondsHello, my name is Arnaud Delorme, and this is a series of videos comparing EEG software pipelines.
0:088 secondsSo this one is about MNE, and the goal is to compare, of course, with EEGLAB.
0:1515 secondsI'm the main software developer of EEGLAB, and of course, this series is going to be extremely, extremely, extremely objective.
0:2929 secondsSo now let's get started with MNE, and here I'm going to use Jupyter notebook.
Chapter 2: Creating a notebook and importing BIDS
0:3636 secondsSo I'm going to create a new python 3 [script], and then I'm going to call it MNE_process2.
0:5353 secondsSo first, I'm going to import a BIDS dataset because the goal is to compare pipelines across BIDS datasets.
1:011 minute, 1 secondSo, actually, I have found that googling for MNE is more effective than searching on MNE directly.
1:091 minute, 9 secondsAnd so here I'm going to just copy and paste these commands. Import MNE.
1:191 minute, 19 secondsI've already installed MNE.
1:201 minute, 20 secondsThat's one of the painful things with MNE, by the way, is that you never have enough libraries, so you have to install them one by one.
1:321 minute, 32 secondsAnd if you're not a programmer, this can be daunting because you usually have to close your notebook and reopen the notebook.
1:391 minute, 39 secondsYou have to install about ten different libraries.
1:411 minute, 41 secondsLuckily, here I have them all installed, so I won't have to do that, but if you have an error, most likely, you're missing a library that you haven't installed.
1:501 minute, 50 secondsSo it's not installed enough to install MNE; you have to install MNE BIDS; you have to install many others to get everything to work properly.
1:591 minute, 59 secondsSo here I'm going to set the BIDS path and "How do you read BIDS datasets" "Reading a BIDS dataset."
2:072 minutes, 7 secondsSo here, actually, this is the line I need to import,  
2:182 minutes, 18 secondsand this is to set the BIDS path so I can just set it to wherever it is on my disk.
2:232 minutes, 23 secondsSo my bids_root here is dot, dot, parent, dot, dot, "d," "s," zero, zero, three, zero, six, one.
2:392 minutes, 39 secondsSo let's see if that works. Yeah. Oh, it didn't work.
2:442 minutes, 44 seconds"Session not defined." So that's that was another problem I had was that you had to edit these command lines.
2:522 minutes, 52 secondsIt doesn't work by default. Maybe if I put nothing, here, it's going to work.
3:043 minutes, 4 secondsOk, this worked. So BIDS path has been defined. And then, there are several different BIDS commands.
3:143 minutes, 14 secondsThey are mostly for exporting data. There's a BIDS command at import time that allows you to define the bad channels, so
3:223 minutes, 22 secondsit's mark_channels, and every time you import a dataset from this BIDS folder, they'll be marked as bad.
3:323 minutes, 32 secondsBut I've actually found it easier to just import the raw data and drop the channel.
3:403 minutes, 40 secondsSo that's what we're going to do right now. We're not going to mark the bad channels. So we define our BIDS path, and then there is a function to import the dataset.
3:503 minutes, 50 secondsSo now we're going to import the dataset. So how do we import the data?
Chapter 3: Importing the EEG data
3:573 minutes, 57 seconds"Reading the data," here  "Read the data" read_raw_bids.
4:044 minutes, 4 secondsAll right, so   let's see what happens here.
4:144 minutes, 14 secondsSo I finally figured it out. First, you have to type bids_path.match(), and then you can type read_raw_bids with the
4:234 minutes, 23 secondsfirst object like this -- so you don't type "subject." There we go.
4:304 minutes, 30 secondsOk, so that's importing the channels. Then, actually, I don't want to process these channels, so I'm just going to drop them.
4:404 minutes, 40 secondsThere's also an issue with this function -- I'll submit a bug report about determining the type of the channel.
4:474 minutes, 47 secondsWhile Brainstorm and EEGLAB determined the type just fine, this function has problems: it assigns EEG to two of these channels where they're not EEG.
4:594 minutes, 59 secondsSo here we're going to drop channels. Ok, so I've dropped some channels, so 64 EEG channels.
5:085 minutes, 8 secondsI've read my raw data. And the next step is I like to set the reference: so I think it's set_reference.
Chapter 4: Setting the reference and montage
5:205 minutes, 20 secondsset_eeg_reference? And then, all right, let's look it up.
5:395 minutes, 39 secondsref_channel, i think it's  average ref_channels="average" Ok I have set the reference.
5:535 minutes, 53 secondsNext, after setting the reference, I want to set the montage.
6:156 minutes, 15 secondsYeah, that's the one.
6:166 minutes, 16 secondsI used "easycap." Ok, so that's loaded. We can try plotting it.
6:306 minutes, 30 secondsOk, so that's the full montage, and then we can assign it to a dataset so when we read the dataset.
6:416 minutes, 41 secondsset_montage So we're just going to assign it to a dataset.
6:546 minutes, 54 secondsAnd ours is called raw. So this is assigned so that we can plot the sensors.
7:067 minutes, 6 secondsAnd so MNE takes care of automatically selecting the correct electrodes.
7:147 minutes, 14 secondsSo there's much less here than there was before in the actual montage. The next step is to filter the data.
7:237 minutes, 23 secondsI found this command in the tutorial, looking in the filtering section of the tutorial.
Chapter 5: Filtering and Autoreject intro
7:317 minutes, 31 secondsSo here I'm just going to copy it so.
7:347 minutes, 34 secondsIt's going to be a high pass filter of 0.5 hertz, and you can select either a linear or nonlinear filter.
7:427 minutes, 42 secondsThe default is a linear filter. So that's done filtering.
7:477 minutes, 47 secondsAnd then, after filtering, I need to extract some data epochs.
7:537 minutes, 53 secondsSo I did search for methods to reject continuous data, and I didn't find any automated methods to reject continuous data.
8:048 minutes, 4 secondsThey are automated methods to reject epoched data, though, and the main one is this additional library called autoreject.
8:148 minutes, 14 secondsSo that's not part of MNE itself, and it has a different website and you have to do a separate installation.
8:208 minutes, 20 secondsBut this one was made by Mainak Jak, who was working tightly with Alexandre Grandfort, who was one of the main developers of MNE, so really close to the core.
8:368 minutes, 36 secondsSo I trust what he did. Also, I was on his Ph.D. committee, so I read his paper, and most of his thesis was actually about one of these methods.
8:468 minutes, 46 secondsSo I'm going to use this method "autoreject" first because I'm relatively familiar with it and second because I think that's the only one to do automated rejection.
8:558 minutes, 55 secondsBut before doing that, I need to extract some data epochs.
9:009 minutesAnd this is the part where I struggled because even though I imported the EEGLAB dataset
Chapter 6: Extracting data epochs
9:079 minutes, 7 secondsand even though the events are present, there are what they call MNE annotations -- these
9:169 minutes, 16 secondsare not standard events, and so I need to convert them to events first.
9:229 minutes, 22 secondsAnd so, there was a little bit of searching to convert annotations to events.
9:289 minutes, 28 secondsThis is the command here.
9:329 minutes, 32 secondsEvent to annotation MNE.
9:479 minutes, 47 secondsThat's this one. So this line will do.
9:579 minutes, 57 secondsSo raw. And once I've done that, so you have an event dictionary that assigns numbers to your events.
10:1010 minutes, 10 secondsAnd actually, MNE can only extract epochs based on these numbers.
10:1410 minutes, 14 secondsBut you can give it a dictionary, so it can find the annotation which corresponds to these numbers.
10:2110 minutes, 21 secondsI think, like compared to EEGLAB, for example, in EEGLAB, you can have strings, you can have numerical events -- you don't need to have annotations and events separately.
10:3010 minutes, 30 secondsSo it's a little bit of juggling here to figure out how to do that.
10:3510 minutes, 35 secondsAlso, even though the MNE documentation is really good, this is not a part where it's excelling.
10:4210 minutes, 42 secondsI mean, it took me some time.
10:4310 minutes, 43 secondsYou see, here, this is not in the official documentation -- this is in the community discussion.
10:5110 minutes, 51 secondsSo, now I'm ready to epoch, and so
10:5910 minutes, 59 seconds"MNE extract epochs from events"
11:1111 minutes, 11 secondsSo first, I'm going to extract the epoch -- just copying and paste here.
11:1711 minutes, 17 secondsSo that's where you have to copy the event dictionary right here. And this is where you put the events from annotations.
11:2511 minutes, 25 secondsAnd that should work. Let me show the epochs.
11:3511 minutes, 35 secondsAnd it has responses to different types of epochs. Here, it shows you different types of epochs.
11:4411 minutes, 44 secondsSo I'm going to select only the oddball with responses and the standard.
11:5111 minutes, 51 secondsAnd so this is a p300 experiment some sounds beep beep beep boop beep beep, and so the beeps are the standards and the boobs are the oddballs.
12:0612 minutes, 6 secondsSo, I want to see the response to the oddball, and we use the same dataset for other experiments, and it's also available in the description right here.
12:1512 minutes, 15 secondsThe whole BIDS [dataset] is available, but so let's just select these two events. And, here, I'm going to call it epoch_all.
12:2912 minutes, 29 secondsAnd here I'm just going to select these specific events. I think you do it like this.
12:3712 minutes, 37 secondsOk, so these are being selected, and now the next step is to reject artifacts.
Chapter 7: Rejecting artifacts with ICA
12:4612 minutes, 46 secondsAnd for this, it took some searching, so there is the Autoreject MNE, and so that's a different website.
12:5812 minutes, 58 secondsYou see it here, how to install it, etc. How to use it?
13:0313 minutes, 3 secondsAnd then, you go to the examples "processing workflow with MNE" and "autoreject," and ICA is what I have used.
13:1613 minutes, 16 secondsI've run ICA. Actually, we can just run it right now. So let's run ICA.
13:2613 minutes, 26 secondsThe issue with ICA is that. -- here it's running -- so by chance, we have the right.
13:4013 minutes, 40 secondsDo we have the right reject_log? We're just going to read on all the epochs before the rejection.
13:5013 minutes, 50 secondsSo it's fitting ICA, and running PCA first. And then, I can plot the components.
13:5913 minutes, 59 secondsWhere is this? So plot components like 1 to 10, for example.
14:1114 minutes, 11 secondsFirst ten components.
14:1814 minutes, 18 secondsIt plots them twice because I set no output, so we just put an output, so it doesn't plot them twice.
14:2714 minutes, 27 secondsSo the issue here is that I couldn't find  any method to automatically  detect which components
14:3614 minutes, 36 secondsthese are -- you know, so this is lateral eye movements; this is most likely blink;
14:4214 minutes, 42 secondsbut there is no way to know, to assign, that one is blink, two is lateral eye movements: you have to select them manually, and then you can remove them.
14:5514 minutes, 55 secondsSo that's not suited for automated pipelines.
15:0015 minutesIn EEGLAB, you have different  methods to automatically  select this component, but you don't in MNE. So, unfortunately, I couldn't use ICA.
15:0815 minutes, 8 secondsIf I was processing the data manually, I would be able to say: ok, I want to exclude these components and then remove them from the data.
15:1715 minutes, 17 secondsBut, here, I'm not going to do that because I can't select these components automatically.
15:2315 minutes, 23 secondsSo I'm just going to use the autoreject method without the ICA decomposition.
Chapter 8: Rejecting artifacts with Autoreject
15:3115 minutes, 31 seconds"Autoreject without any other processing," so let's just do that.
15:3915 minutes, 39 secondsAnd the autoreject function is not necessarily super easy to use, mostly because it's very
15:4715 minutes, 47 secondsmathematically oriented, so you have to set cross-validation and then the different methods, etc.
15:5815 minutes, 58 secondsBut they have written a paper about it, so you can look at the paper. I'm just going to use the default that they recommend, right here.
16:0616 minutes, 6 secondsSo let's see if that works. "autoreject is not defined," so that's the one where you have to import it.
16:2016 minutes, 20 secondsok  So now it's doing automated rejection of the data.
16:2916 minutes, 29 secondsSo while this is processing, I'm going to see how we can plot.
16:3916 minutes, 39 seconds"reject_log." Here is the reject line, so let's plot the rejected epochs.
16:5016 minutes, 50 secondsSo these are the ones, the rejected epochs.
16:5316 minutes, 53 secondsNow let's Now that it has dropped some epochs, so I'm going to use this epoch_ar now.
16:5916 minutes, 59 secondsAnd now, the next step is to compute the average. Let's make this one.
Chapter 9: Plotting ERPs
17:1317 minutes, 13 secondsepoch_ar['standard'] and then oddball
17:3417 minutes, 34 seconds"oddball_with_responses" Ok, and now we want to plot them.
17:4417 minutes, 44 secondsSo let's see.
17:4717 minutes, 47 seconds"mne.plot" "topomap"
17:5717 minutes, 57 secondsSo let's try that standard topomap.
18:0218 minutes, 2 secondsWe're just going to plot it at 0.3 And we're going to do the oddball as well.
18:1618 minutes, 16 secondsLet's see. Oh, here I put negative time.
18:3618 minutes, 36 secondsOk, so we plotted our standard and our oddball.
18:4018 minutes, 40 secondsAnd now, you want to export back the data to process it on EEGLAB to be able to compare the pipelines.
18:4718 minutes, 47 secondsSo to do that, we're just going to export all the epochs. So we just use this epoch_ar...
18:5918 minutes, 59 seconds"export" and then test dot set so the export by default as the EEGLAB dataset.
19:0619 minutes, 6 secondsLet's see if that works. Overwrite true. So I have to set overwrite to true.
19:2419 minutes, 24 secondsAnd here it is. It wrote it.
19:2619 minutes, 26 secondsThere is a warning here "invalid events." I have asked the MNE developers, they told me it had been fixed.
19:3319 minutes, 33 secondsBut I don't have the version -- it's like the development version -- and I have installed the standard version.
19:4019 minutes, 40 secondsSo this is it for the MNE presentation.
Chapter 10: Take away
19:4719 minutes, 47 secondsI think the pros and cons I've encountered here are: with MNE, the event handling that's not easy with the annotation and the events.
20:0220 minutes, 2 secondsAlso using interactive window: I haven't used interactive window here, but you can change
20:1020 minutes, 10 secondsthe setting here to pop up some windows, and then you can interact with the windows, but
20:1620 minutes, 16 secondsit isn't clear when you select epochs, or you click how the data goes back to, actually, the command line.
20:2320 minutes, 23 secondsSo I don't know if the interactive windows are really that useful as compared to MATLAB, for example, where it would update the workspace.
20:3320 minutes, 33 secondsIt's harder to do that in Python to have the mat the plots actually update the Jupyter notebook.
20:4120 minutes, 41 secondsWhat I like, though, is the very extensive documentation.
20:4420 minutes, 44 secondsWhen you search for something: the functions are very well documented, and you can usually find what you need relatively easily.
20:5520 minutes, 55 secondsWhat I didn't like, though, is you don't have direct access to the structure of MNE like.
21:0321 minutes, 3 secondsFor example, I can type "epochs." "epochs_ar" and then you can type info, and that gives you access to part of the structure.
21:1521 minutes, 15 secondsIs it info like this? Yeah. It gives you access to part of the structure.
21:2021 minutes, 20 secondsPut "print." And then you can look at digs, for example, so some substructure of that.
21:3921 minutes, 39 secondsSo these are the digitized electrodes, and you can access one of them,   so these are structures
21:4721 minutes, 47 secondsin the FIF format, and they're not documented.
21:5321 minutes, 53 secondsIt doesn't matter that much because MNE has interfaces to these structures.
21:5921 minutes, 59 secondsSo this is object-oriented, so this is an object, and you can actually modify everything
22:0722 minutes, 7 secondsinside the object using functions, but you don't really have access to the internals, from my knowledge.
22:1522 minutes, 15 secondsOr it's not documented,  and that can be problematic  if you want to go deep and debug.
22:2322 minutes, 23 secondsTo directly access this structure in EEGLAB and Fieldtrip, for example, you're much closer
22:3022 minutes, 30 secondsto the internals because you work directly with the structures which are used by EEGLAB, for example.
22:3822 minutes, 38 secondsHere, you always have to  find a function set_channel,  get_data, etc.
22:4422 minutes, 44 secondsAnd again, it's not really an issue, but as a programmer, I prefer to have direct access
22:5122 minutes, 51 secondsto the data structure, especially when it's possible because it's possible here with MNE.
22:5822 minutes, 58 secondsIt would be possible if they wanted to do that.
23:0123 minutes, 1 secondThe reason they didn't do that is they use the FIF, so "F" "I" "F" structure which is
23:0723 minutes, 7 secondsa MEG structure, which I think is very, very complex, so that's why they didn't want to expose that to users.
23:1723 minutes, 17 secondsThe last part I want to mention is about using a notebook versus the MATLAB command line,
23:2623 minutes, 26 secondsand for people who are familiar with MATLAB, even though I can copy and paste code if I
23:3323 minutes, 33 secondswant to start a loop right now to loop across datasets, it's not that simple because everything needs to be in a block.
23:4023 minutes, 40 secondsSo I would have to create a single block and then copy everything within the block, and then I can create a loop.
23:4723 minutes, 47 secondsSo for the MATLAB user, it's just not that flexible, and then if you have something in
23:5323 minutes, 53 secondsthe loop, afterward, everything is indented, so you can't copy and paste anymore onto new cells because then you have  to de-indent everything  or indent it properly, so it's properly executed.
24:0524 minutes, 5 secondsSo that's why I personally don't like about the Jupyter notebook as compared to the MATLAB interface.
24:1224 minutes, 12 secondsI would also say that Python is a more advanced language than MATLAB. It's more for programmers.
24:2024 minutes, 20 secondsMATLAB and R are very abstract for people who don't necessarily know how to program.
24:2724 minutes, 27 secondsPython is for somebody who knows how to program.
24:3224 minutes, 32 secondsIf I didn't know Python, it would have taken me days to figure out first which Python version to use, then how to install the libraries, etc.
24:4224 minutes, 42 secondsThere is a steep learning curve if you're not a programmer for using Python, and I would
24:4724 minutes, 47 secondsdefinitely advise using MATLAB or r instead, which are more abstract languages made for people we don't necessarily know and are not expert programmers.
24:5824 minutes, 58 secondsSo thank you for your attention, and I'll see you in another video where we actually compare these different pipelines.

Referene video: https://www.youtube.com/watch?v=31N8WHioQ3U
