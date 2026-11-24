[Skip to Content](https://www.mdpi.com/1424-8220/20/23/6730#main)

[![](https://mdpi-res.com/cdn-cgi/image/width=32%2Cheight=32%2Conerror=redirect/https://mdpi-res.com/img/journals/sensors-logo-sq.png?e6c5d1b63c26048a)SensorsSensors](https://www.mdpi.com/journal/sensors)

CiteCite

ShareShare

Get Alerted Get Alerted

[Download PDF  PDF](https://www.mdpi.com/1424-8220/20/23/6730/pdf)

- Article

- ![Open Access](https://mdpi-res.com/data/open-access.svg)


25 November 2020

18 Pages

# Reducing Response Time in Motor Imagery Using A Headband and Deep Learning †

Francisco M. Garcia-Moreno \*,

Maria Bermudez-Edo,

José Luis Garrido and

María José Rodríguez-Fórtiz

Department of Software Engineering, Computer Science School, University of Granada, 18014 Granada, Spain

\*

Author to whom correspondence should be addressed.

†

This paper is an extended version of our paper published in: Garcia-Moreno, F.M.; Bermudez-Edo, M.; Rodríguez-Fórtiz, M.J.; Garrido, J.L. A CNN-LSTM Deep Learning Classifier for Motor Imagery EEG Detection Using a Low-invasive and Low-Cost BCI Headband. In Proceedings of the 16th International Conference on Intelligent Environments IE2020, Madrid, Spain, 20–23 July 2020.

[Sensors](https://www.mdpi.com/journal/sensors) **2020**, _20_(23), 6730; [https://doi.org/10.3390/s20236730](https://doi.org/10.3390/s20236730)

This article belongs to the Special Issue [Selected papers from the 16th International Conference on Intelligent Environments (IE2020)](https://www.mdpi.com/journal/sensors/special_issues/IE20_sensors)

More formats

[Version Notes](https://www.mdpi.com/1424-8220/20/23/6730/notes)

[Order Reprints](https://www.mdpi.com/1424-8220/20/23/6730/reprints)

## Abstract

Electroencephalography (EEG) signals to detect motor imagery have been used to help patients with low mobility. However, the regular brain computer interfaces (BCI) capturing the EEG signals usually require intrusive devices and cables linked to machines. Recently, some commercial low-intrusive BCI headbands have appeared, but with less electrodes than the regular BCIs. Some works have proved the ability of the headbands to detect basic motor imagery. However, all of these works have focused on the accuracy of the detection, using session sizes larger than 10 s, in order to improve the accuracy. These session sizes prevent actuators using the headbands to interact with the user within an adequate response time. In this work, we explore the reduction of time-response in a low-intrusive device with only 4 electrodes using deep learning to detect right/left hand motion imagery. The obtained model is able to lower the detection time while maintaining an acceptable accuracy in the detection. Our findings report an accuracy above 83.8% for response time of 2 s overcoming the related works with both low- and high-intrusive devices. Hence, our low-intrusive and low-cost solution could be used in an interactive system with a reduced response time of 2 s.

Keywords:

[neural networks](https://www.mdpi.com/search?q=neural+networks); [deep learning](https://www.mdpi.com/search?q=deep+learning); [motor imagery](https://www.mdpi.com/search?q=motor+imagery); [wearable](https://www.mdpi.com/search?q=wearable); [EEG](https://www.mdpi.com/search?q=EEG); [BCI](https://www.mdpi.com/search?q=BCI); [users’ interaction](https://www.mdpi.com/search?q=users%E2%80%99+interaction); [response time](https://www.mdpi.com/search?q=response+time)

## 1\. Introduction

Health care professionals are beginning to use wearable devices for patient monitoring and clinical practice. The wearable data can be analyzed with machine learning (ML) algorithms and consequently predict, prevent, or design an intervention plan \[1\]. Wearables with different types of built-in sensors (mechanical, physiological, biochemical, and bioimpedance) can measure the physical and mental state of the individuals. They can also act as actuators (output devices), allowing users to interact with the environment. For example, some wearables, such as smart glasses and vibration bracelets (sometimes in combination with other static sensors in the environment, e.g. camera, presence, etc.), provide feedback about users’ interactions or guidance during different activities \[2,3,4\]. Some commercial wearables could replace expensive medical devices under specific circumstances. Wearables lead to new possibilities in research. Their main benefits are that they are not tied to clinical environments. They can rather be used anytime and anywhere, even outside, i.e., in an ecological way. Additionally, they gather big quantities of data in an objective and precise way. Wearables have been used in evaluation and intervention systems in several healthcare areas, such as healthy ageing, to help the elderly living independently, increasing their autonomy and improving their quality of life \[5,6\]; and impaired persons \[2,7,8\].

In particular, some sensors record the brain activity through electroencephalography (EEG) signals to make decisions or to control the environment by evaluating the mind state of the user. Different analyses of data from EEG signals can discover patterns or anomalies of the user’s behavior. Even in the absence of movement, a headband can measure thinking activity, such as motor imagery or goal-oriented thinking, which can be used to interact with a computer system \[9\]. For example, if the user is thinking about pressing a button on a PC screen, the analysis of the EEG signals could detect such intention, and with the help of an application, actually press the button.

Most of the work performed with EEG signals use intrusive brain computer interfaces (BCI) devices, normally inside hospitals \[9\]. These traditional BCIs have up to 256 channels (electrodes) and are uncomfortable to wear in outdoor activities, because they need to be in direct contact to the head scalp (it needs even a conductive gel) at different locations, involving expensive machinery and cables paired to the head of the user \[10\]. The low-cost and low-intrusive EEG headbands, with only a few electrodes, are more comfortable (without cap, cables, and conductive gels) and portable than intrusive EEG devices. [Figure 1](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f001) summarizes the differences between traditional EEG devices and EEG headbands. EEG headbands could replace traditional EEG machinery for some tasks, especially in combination with ML techniques, which could learn different states of the mind. These headbands prioritize the usability (user-friendly), and the adoption of the headbands by the general public, due to its low-price, versus the accuracy and precision of the data.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g001-550.jpg)

**Figure 1.**
Differences between traditional EEG devices and wearable EEG headbands.

Our aim is to explore the potential of low-cost and low-intrusive commercial BCIs on the classification of motor imagery within a short period of time, i.e., that our classifier could detect the motor imagery within a few seconds (less than 10 s) after the subject starts thinking on that movement. In particular, the Muse headband, made by InteraXon \[11\], of which sensors record electroencephalography (EEG) signals through four channels located around the head of a person. These positions follow the 10–20 international standards \[12\]. In our previous work \[13\], we explored the possibilities that the Muse headband offers on the detection of motor imagery. Specifically, we implemented a deep learning (DL) model that could detect left and right hand motor imagery with an accuracy of 98.9%, using data from several users and with 20 s session size. These results, although quite accurate, means that it is not possible for an actuator or application to respond before the session ends. For example, if we need to detect the brain activity of a user in order to press a button (left or right bottom) on a screen, the system needs to wait the 20 s of the session and then classify it (left or right) before responding. Most of the previous works on motor imagery use session sizes bigger than 10 s to ensure they capture the activity of the brain. Only few works use session sizes smaller than 10 s but with intrusive BCI devices. This paper aims at extending our previous work by exploring different session sizes, and therefore to check the response time of an actuator. Specifically, our aim is to check what is the smallest response time that still obtains a decent accuracy on detecting motor imagery. To that end, we performed several experiments with different session and window (splits within the sessions) sizes. Additionally, we improved our previous deep learning model: with different preprocessing techniques, such as averaging data from sliding windows and noise removal; and applying some tuning techniques to prevent overfitting, such as early stopping. Afterwards, we validate our findings by classifying the left/right motor imagery in sessions where the subject is continuously changing directions every few seconds.

The remainder of this paper is organized as follows. [Section 2](https://www.mdpi.com/1424-8220/20/23/6730#sec2-sensors-20-06730) describes the related work concerning BCI devices and ML algorithms applied to motor imagery, paying special attention to session size. [Section 3](https://www.mdpi.com/1424-8220/20/23/6730#sec3-sensors-20-06730) introduces the Material and Methods, and also presents the deep learning proposal for classifying two motor imagery tasks: left and right hand movement imagery. [Section 4](https://www.mdpi.com/1424-8220/20/23/6730#sec4-sensors-20-06730) registers and analyzes the results or our experiments. Finally, [Section 5](https://www.mdpi.com/1424-8220/20/23/6730#sec5-sensors-20-06730), concludes the paper and describes the future work.

## 2\. Related Work

In recent years, deep learning (DL)—a subfield of machine learning—is gaining momentum. An enormous amount of papers using DL have been published in different areas \[14,15,16,17\]. Health is one of such fields \[17\] and even DL is commonly used to analyze EEG signals \[18\]; with obvious restrictions on mobility. During the execution of body part movements or their imagination (motor imagery), such as the hands or eyes, some signals originate in our brain, hence, we can use this correlation to detect movement or intention of movements. Brain activities have different frequencies and can be measured using EEG for driving a BCI system, because they can provide high temporal resolution, reflecting brain dynamic changes in milliseconds \[10,19\]. The signals measured can be stored and analyzed by means of features extraction to classify the movements with which they are related, inferring the intention of the user to move a specific part of the body, for example, the right or left hand. However, most of the research uses accurate and expensive devices, which are quite intrusive, as the users need to stick sensors all over his/her head, connected with cables to expensive machines \[18\]. Only a few researchers have experimented with low-cost and low-intrusive EEG devices, such as headbands \[18\]. For example, Bird et al. \[20\] used the DL technique long short-term memory (LSTM), which is a type of recurrent neural network (RNN), to learn the attentional emotion and sentiment of one user while providing visual stimuli.

As mentioned above, traditional EEG devices are high-cost, invasive (electrodes implanted in the brain), intrusive and require user-training and long calibration time \[19,21\]. Although there are non-invasive devices (such as EEG caps) which obtain the EEG data, placing electrodes to the scalp with a conductive gel, they are still high-intrusive because they need an awkward cap with cables linked to machines \[10\]. Thus, they are uncomfortable to wear in outdoors activities for the users. Nonetheless, there are new wearable devices, usually called BCI headbands. They are low-cost, non-invasive, and low-intrusive, which are more comfortable than intrusive EEG caps, because they do not need conductive gels or any cable. One example of these headbands is Muse, that we used in this research. The low-cost and low-intrusive Muse headband has been used to recognize users and a range of activities (reading, listening to music, playing computer games, watching movies, and relaxing) \[22\], movements (jaw-clenching and head and eye movements) \[23\], facial expressions \[24\], motor imagery \[13,25,26\], etc.

Most of the previous studies on motor imagery classification applied ML/DL algorithms use EEG recordings greater than 10 s. The BCI devices were both low-intrusive and intrusive. Both Zhang et al. \[27\] and Chen et al. \[28\] classified 5 intentions (eyes closed, opening-closing both feet, both fists, left fist, and right fist) with the LSTM technique achieving an accuracy close to 98%, but using 120 s-session size from MI-EEG dataset recorded with a high-intrusive EEG cap (Electro-Cap International USA). Rodriguez et al. \[25\] achieved 80% accuracy applying convolutional neural networks (CNN) and LSTMs layers to learn 4 motion intentions of a single user (hand, foot, mathematical activity, and relaxation state), but the response time was 30 s. Garcia-Moreno et al. \[13\] also used CNN+LSTM to classify 2 intentions (right and left hands), reaching 98.9% accuracy for 20 s response time. Li et al. \[26\] used SVM for classifying left and right hands motor imagery. The average accuracy of the eight participants was 95.1% accuracy (the best individual participant’s accuracy was 98.9%), with a response time of 10 s.

Only few studies on motor imagery detection used EEG-recording durations lower than 10 s. However, either they used intrusive EEG devices or caps (such as Easycap, Germany or Electro-Cap International, USA) placed on the scalp (a conductive gel or paste is needed); or they used public datasets recorded with intrusive devices (such as MI EEG \[29\], Datasets 2A \[30\] and 2B \[31\] of BCI Competition IV \[32,33,34,35,36,37,38\]. For example, the studies \[39,40\] were one of the first approaches on motor imagery classification, where they applied logistic regression (LR) and reached an accuracy of 90.5% with recordings of 3 s using intrusive EEG devices. In 2011, Bhattacharyya et al. \[32\] used 9 s-recordings with an intrusive BCI and applied SVM for left and right motor imagery, achieving 82.14% accuracy, although they use unusual validation split (50–50%, instead of 90–10% or 80–20%). Recent studies \[33,34,35,36,37,38\] used DL techniques such as CNN and LSTM with recordings of 2–5 s (the best results reached an accuracy of 93.9% with recordings of 4 s \[36\]), using high-intrusive EEG caps and intra-subject protocol. Two of these recent works \[34,37\] used only a few electrodes; 3 out of the 22 of the original dataset \[31\]. In particular, the work of Ha and Jeong \[37\] achieved the best accuracy, which is 78.44%. They also obtained the results by averaging 9-subject’s accuracies (intra-subject). However, both studies used data recorded with high-intrusive EEG devices. Only one of these recent work \[38\] reduced the response time to 2 s with a 70% accuracy for intra-subject (by averaging 9-subject’s accuracies) and 40% for cross-subject. However, this work also use data from a high-intrusive EEG cap with 22 electrodes.

In conclusion, previous works on motor imagery focus on the accurate detection of the brain activity, rather than on the response time of a potential actuator. Hence, the session sizes are generally big (bigger than 10 s) to ensure that the activity of the brain is accurately captured (see [Table 1](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-t001), sorted by session size in descending order). Only a few works lower the session size to 4 or 5 s but using intrusive EEG devices. Although some of these works use only 3 or 6 channels of the intrusive device, and therefore, they could resemble a low-intrusive device with only few sensors, the accuracy is below 78% for 4 s session size. We will study in this paper how to lower the session size (lower than 4 s, if possible), but maintaining the accuracy above 80%. We chose 80% because most of the related work using session-sizes up to 4 s report an accuracy lower than 80%.

![](https://pub.mdpi-res.com/img/table.png)

**Table 1.**
Review of previous works about motor imagery using machine learning.


## 3\. Materials and Methods

This section describes the experiment protocols that we have followed; the foundations of the algorithms we have used (deep learning); as well as the workflow proposed for our DL pipeline.

### 3.1. Experiment Protocols

We performed two sets of experiments. The first set explores the reduction of session-sizes and window-sizes, keeping a decent accuracy of the motor imagery detection. To that end, we performed several experiments with different window and session sizes for each motor imagery (right and left). The second set validates the minimum response time achieved in the first set. To that end, we performed several experiments in which the participants where continuously changing direction in motor imagery every few seconds.

Since the movement of eyeballs have an impact on brain waves \[26\], participants in every experiment rotated the eyes in the corresponding direction while imagining to pick up a bottle of water, but avoiding to move the hand, to touch the bottle or to blink the eyes.

#### 3.1.1. Exploring Response Time Reduction

For the first set of the experiment, we recruited four healthy adults between the ages of 33 and 55 (3 females and 1 male).

We recorded forty EEG sessions per participant with a low-intrusive headband (see [Figure 2](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f002)), performing two different tasks: motor imagery for left and right hands (20 sessions per hand). Each session lasted 20 s and we labelled them (0–1) depending on the tasks (left/right hand). These sessions took place in a silent and distraction-free environment, as the lack of concentration could influence the results.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g002-550.jpg)

**Figure 2.**
A participant wearing the low-intrusive EEG headband.

Summarizing, the experimental protocol consisted of these ordered steps:

- The participant is sitting down on a chair with arms extended in parallel, resting on a table.

- A bottle of water is on the table, approximately 5 cm to the left of the left hand.

- The participant’s head faces forward, while the eyes rotate to the left, looking to the bottle.

- We asked the participant to imagine picking up the bottle with the left hand, but without moving the hand only thinking about it for 20 s.

- Then, we asked the participant to relax and to close the eyes for 20 s.

- We move the bottle on the right side of the table (approximately 5 cm to the right of the right hand).

- The participant repeats steps 3–5, but for right hand motor imagery.

- We repeated steps 2–7 for 20 times for each participant.


#### 3.1.2. Validating the Response Time Reduction

To validate the results of the first set of experiments, we created a second set of experiments in which we tried to detect the changes in the motor imagery (right or left) in a continuous session. Due to the restrictions of the pandemic of 2020 and lockdowns, we could not use the same participants of the first experiment. In this second experiment, we recruited three new healthy adults—2 females and 1 male—aging 33–50.

The protocol for this set of experiments consisted of the following ordered steps:

- The participant is sitting down on a chair with arms extended in parallel, resting on a table.

- Two bottles of water are on the table. One of them is approximately 5 cm to the left of the left hand and the other bottle is 5 cm to the right of the right hand.

- The participant’s head face forward, while the eyes rotate to the left, looking to the bottle.

- We asked the participant to imagine picking up the bottle with the right hand, but without moving the hand; only thinking about it for 6 s.

- Then, we asked the participant to imagine picking up the bottle with the left hand, but without moving the hand, only thinking about it for 6 s.

- We repeated steps 4–5 for 5 times for each participant: 1 min in total.

- Then, we repeated steps 1–6 for 20 times.


### 3.2. Deep Learning Foundations

Deep learning has been traditionally used for computer vision, speech recognition, or natural language processing, and has been extended recently to several fields \[15\]. Additionally, in EEG signals, DL has been successfully used in the last years \[18\].

DL applies multiple iterative non-linear transformations of data, simulating the connections of the neurons in a brain. The parameters of the transformations are refined iteratively by minimizing a cost function (i.e., minimizing the error between the predicted and the real signal). DL means several layers of neural networks. However, there is not a consensus on how many layers make it deep. In practice, several DL approaches use just three layers. In a neural network, we have neurons or units organized in these layers: one input layer, one output layer, and one or more hidden layers.

The hidden layers of a deep neural network could be fully connected (FC, also known as the dense layer), recurrent neural network (RNN), or convolutional neural network (CNN). In a FC, all neurons received as input all the weighted outputs of the preceding layer. Generally, it is followed by a non-linear activation function (such as relu and sigmoid). In an RNN, one neuron receives the preceding output of the previous layers and its own output of the previous values.

In particular, one of the most used layers in an RNN is the long short-term memory (LSTM). As LSTM layers are recurrent, they retain memory of the previous time step. This feature makes these layers suitable for time series where the lags between events are uncertain. LSTM hidden layers (neurons) are called units. These units are inside a cell. Like RNN, the LSTM cell has a state and therefore can remember information of the previous timestep (see [Figure 3](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f003)). The common input of an LSTM is a triplet consisting of samples, timesteps, and features.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g003-550.jpg)

**Figure 3.**
Long short-term memory (LSTM) network diagram.

In a CNN, the outputs are convoluted, and one neuron only takes a subset of output signals (the closest outputs) of the previous layers (depending on the convolution of said outputs). CNN layers detect better the spatial component of the data, which means they can select the best features, and the RNN layers detect better the temporal component of the data \[18\].

### 3.3. Deep Learning Pipeline

This section describes the workflow of our DL pipeline which consists of three main steps: (1) EEG data acquisition; (2) Data preprocessing; and (3) DL architecture for building a model to classify two imagery movement intentions. [Figure 4](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f004) presents the pipeline which will be explained in detail in the next subsections.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g004-550.jpg)

**Figure 4.**
Deep learning pipeline: data acquisition, preprocessing, and deep learning architecture.

#### 3.3.1. EEG Data Acquisition

Although previous studies commonly measure hand movements and motor imagery with electrodes located in the primary motor cortex (C3 and C4 electrodes), they use high-intrusive and high-cost EEG devices, which have a lot of cables and electrodes covering all of the lobes of the brain \[25,27,28,32,33,34,35,36,39,40\] (See [Figure 5](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f005)). Low-cost and low-intrusive EEG headbands have less sensors than the intrusive devices, and do not usually have electrodes in the central area of the brain—motor cortex—( [Figure 5](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f005), red color). Usually, they have surrounding electrodes located on frontal ( [Figure 5](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f005), pink color) and temporal ( [Figure 5](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f005), blue color) brain areas. The frontal brain lobe is related to brain functions such as movement control, reasoning, emotions, speech, or problem solving \[41\]. In addition, the temporal lobe is related to auditory stimuli interpretation, meaning, memory, and processing \[41\]. Thus, the electrodes of these wearables could potentially measure motor imagery. In fact, previous studies \[13,25,26\] using low-intrusive headbands reached accurate results detecting motor imagery, although they use recordings longer than 10 s (as we presented in [Table 1](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-t001)).

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g005-550.jpg)

**Figure 5.**
Muse electrodes position and brain functions.

We used a Muse headband (version 2) by InteraXon \[5\], an EEG wearable device with 4 electrodes (channels) which can detect brain signals in a low-intrusive way. This device records EEG using 4 gold-plated cup bipolar electrodes, which are located on the frontal and temporal brain areas. [Figure 5](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f005) shows (in light green) the location of the electrodes that follows the 10–20 international standard and the brain areas covered. These active electrodes (or channels) are: TP9 (left ear), TP10 (right ear), AF7 (left forehead), AF8 (right forehead) for average sized heads. The frontal electrodes could be placed in the location of F7 and F8 electrodes for small sized heads as Li et al. \[26\] mentioned. The reference electrode in Muse is Fpz. It does not capture brain signals, but measures the potential differences (voltage) between the active electrodes and Fpz.

Since Software Development Kits (SDK) by InteraXon were discontinued (preventing software developers or researchers to create their custom applications), we used the Mind Monitor application \[18\] to record the brain signals in real-time.

In the headband, each channel (TP9, TP10, AF7, and AF8) captures a raw EEG signal, measured in microvolts (μV). Thus, we have four raw EEG signal data in total. These raw data consist of 4 signals coming from the 4 channels and they are ranging from 0 to 1682 μV approximately (see a signal sample in [Figure 6](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f006), ranging from 600 to 800 μV). The Mind Monitor app supports collecting the five common brain waves, or frequency bands (α, β, δ, γ, and θ) and applies a notch filter of 50 Hz to delete electrical power interferences. This app automatically processes the raw data coming from each channel to obtain the brain waves, using the logarithm of the power spectral density (PSD). In ascending order, the frequency bands obtained are: (1) delta (<4 Hz, common in continuous-attention tasks), (2) theta (between 4 and 7 Hz, appears in repressing a response or action), (3) alpha (between 8 and 15 Hz, spikes when relaxing or closing eyes), (4) beta (between 16 and 31 Hz, displays active thinking, focus, high alert, or anxiety), and (5) gamma (>32 Hz, reflects cross-modal sensory processing). [Figure 7](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f007) shows these 5 waves per each of the 4 channels (in total 20 signals) for left and right hand motor imagery. Furthermore, the headband also records other signals such as accelerometer, heart rate, breath, and muscle movement sensors (allowing to record blinking and jaw clenching). Although, some of these sensors are neither supported for developers nor by the Mind Monitor app.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g006-550.jpg)

**Figure 6.**
Sample of raw EEG signal data through the four Muse channels.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g007-550.jpg)

**Figure 7.**
Sample of a participant’s EEG signal for the five waves per channel. The left figure shows the brain waves for left-hand motor imagery and the right figure shows the brain waves for right hand motor imagery.

A signal vector can be represented as follows \[X1t = 0, X2t = 0, X3t = 0, X4t = 0\], where X is the point of the signal at time 0 and for the channels 1, 2, 3, or 4 (i.e., TP9, TP10, AF7, and AF8). Therefore, in this way, we can represent the vectors of every wave type replacing “X” for the corresponding Greek letter (α, β, δ, γ, and θ).

#### 3.3.2. Data Preprocessing

First, we need to preprocess a total amount of 20 brain wave signals recorded at a sampling rate of 256 Hz (default value). Since the Mind Monitor app could receive these data with a small delay, we have to align the signals. Additionally, sensors are prone to produce missing values. To avoid inconsistencies in the data, we interpolate the signals to fill up the missing values when possible (small chunks of missing values).

Second, we carried out a noise removal using an exploratory data analysis (EDA) in order to investigate the spatial representation. We could visualize all the signals for left and right hand imagery motions and discarded the noisy signals, mainly due to a lack of contact with headband electrodes on the participant’s skin.

Third, we segmented the resulting data in different session sizes. As we mentioned in previous sections, we have data recorded during a session size of 20 s. Since our aim is to decrease this session size in order to reduce the response time of the prediction, we segmented the data in different session sizes. This preprocessing consisted in getting the signal data from the start of the recording and discarded the rest of the session data; simulating different sessions with different session size. In particular, we use sessions from 1 s to 20 s in intervals of 0.5 s (i.e., \[1, 1.5, 2, 2.5, ..., 19.5, 20\]). We also use small session sizes of \[0.01, 0.025, 0.05, 0.1, 0.25, 0.5\] seconds. In addition, we discarded the first two seconds of all recordings in order to prevent some noisy values, due to the setup of each experiment; and the subject needs to start the concentration process.

Fourth, we performed a new data segmentation again (in windows) to each session resulting from the previous segmentation, applying sliding windows with 50% overlapping (see [Figure 8](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f008)). We decided to use overlapping as a data augmentation technique, because this increases the sample size re-using the existing data, contributing to improve accuracy and stability \[18\]. We extracted the values Xit, (where i is the channel and t the time) of each signal corresponding to a window size. The number of values per signal depends on the window size and sampling rate (Equation (1)). For example, for a 2.5 s window at a sampling rate of 256 Hz, the number of values of a signal is 640 (“points” in [Figure 8](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f008)). Since the timestep parameter of LSTM layers is the number of windows in which we can split the complete session, we applied the arithmetic mean to average those 640 points of each signal. Hence, we constructed one vector per window. This vector will be the neural network input. For example, if we have a window size of 2 s and sampling rate is 256 Hz, the number of windows (timesteps) will be 512. We tested with several windows sizes (0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 1.5, 2, 2.5, and 5), in order to get the best performance for every session and window (as in previous works \[42,43\]):

signalvaluesperwindow⁢=⁢windowsize⁢(inseconds)samplingrate⁢(inseconds).

(1)

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g008-550.jpg)

**Figure 8.**
Construction of vector windowed input for a 20-session size applying 50% overlapping of sliding windows. ( **A**) Data from one participant with the 20 brain waves (5 waves per each of the 4 channels—AF7, AF8, TP9 and TP10) before segmentation in windows. ( **B**) Detailed vector values of a single window and the final vector, calculated as the arithmetic mean of the window vectors.

Finally, for every window, we can represent the vectors as a concatenation of the 5-wave values, where its components are the values of every wave signal (α, β, δ, γ, and θ) of each EEG channel (In [Figure 8](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f008), the superindices 1, 2, 3, and 4, corresponding to TP9, TP10, AF7, and AF8). The vectors are represented as:

\[α1, α2, α3, α4, β1, β2, β3, β4, δ1, δ2, δ3, δ4, γ1, γ2, γ3, γ4, θ1, θ2, θ3, θ4\]t = i where i is the time, which increases in intervals of 256 Hz (0.00390625 s).

#### 3.3.3. Deep Learning Architecture

In this work, we propose a DL architecture based on 1D-CNN and LSTM layers ( [Figure 9](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f009)). The 1D-CNN layer is used to extract the most relevant signals, hereafter referred to as features, (out of the initial 20); and LSTM neural network is used to learn the sequence of the time series. In addition, we tuned the parameters of the layers (e.g., neurons) until we get the best performance. The architecture is the following:

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g009-550.jpg)

**Figure 9.**
DL Architecture proposed based on 1-dimensional convolutional neural network (1D-CNN) and long short-term memory (LSTM) layers.

- The input layer. This layer is three-dimensional following this triplet (samples: None, timesteps: number of windows, features: 20). In our case, samples are the number of observations, i.e., the total number of recordings, which the DL model does not know a priori and for that reason is “None”. Since we used 50% overlapping of sliding windows, we defined the timesteps as the number of windows covering the full session (in total, 2n − 1 windows). In addition, features, in our case, are the number of signals, i.e., twenty.

- A 1D-CNN layer with 32 filters of size 1; and kernel size equals 1, which means that each output is calculated based on the previous 1 timestep.

- A LSTM layer with 32 neurons. In order to prevent overfitting, we used 0.1 dropout, 0.0000001 regularizer and early stopping \[44\]. Early stopping ensures that the neural network stops the training at a certain epoch where further training would overfit the model.

- A fully connected layer with a softmax function activation, for performing the classification of the two motor intentions.


The implementation of the signal processing and the DL model architecture were coded with the Python and Keras library \[45\]. In Keras, the sample value of the input triplet is commonly set as “None”, because we do not know the total amount of samples to use a priori in the training phase. Therefore, the algorithm will accept any number of samples. Afterwards, when we train the model, we specify the samples split for training and validation.

In the deep learning domain, it is common to split the sample size in three datasets: (1) training; (2) validation: unseen data by the training phase; (3) and testing, unused data in training and validation. Furthermore, for the training and validation, it is common to split the datasets into 80–20% or 90–10% partitions depending on the available dataset size. In our case, we split the data into 80% for building the model and 20% for testing and, finally, we split again this 80% into 80% for training and 20% for validation. Finally, we use accuracy (correct predictions/total predictions) as the performance metric to validate our DL model.

## 4\. Results

### 4.1. Set of Experiments 1: Exploring Response Time Reduction

Before running the experiments, we discarded several recording sessions (104) that reported a lot of noise in several signals (see [Figure 10](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f010)). For example, [Figure 10](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f010) in the left-hand size shows that the recordings do not show any variation of the signals. We believe this is due to the wrong contacts of the sensors with the skin of the participant. The right-hand side of [Figure 10](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f010) shows some signals with outliers. Ultimately, the sample size consisted of 56 samples corresponding to two participants (28 recordings per participant) and with a total recording duration of 17 s (reduced from 20 s because some recordings did not reach 20 s after the preprocessing phase). Although the rest of the participants had some clean recordings, they were discarded because we set a minimum of 14 recordings to compare them, and they do not match this requirement.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g010-550.jpg)

**Figure 10.**
Examples of two noisy signals. ( **Left**) Recordings do not show any variation of the signals, possibly due to wrong contact with the skin. ( **Right**) Some signals with outliers in Delta TP9/TP10.

In [Figure 11](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f011), we present the results of the experiments. The x-axis represents the session size (measured in seconds) and y-axis is the test accuracy performance. Each subgraphic corresponds to different window size configurations as we explain below.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g011-550.jpg)

**Figure 11.**
Test accuracy curves for different window sizes. ( **A**) Unstable accuracies for very little window sizes. ( **B**) Stable accuracies from 6.5 s session size. ( **C**) Some stable window sizes from 4 s session size. ( **D**) Best stable window sizes between 2 and 4 s of session size.

As shown in [Figure 11](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f011) section A, little window sizes (0.01, 0.025, 0.05, 0.1;) reported the worst results, because they never had a stable accuracy over the different session sizes. Intermediate window sizes (0.25, 0.5, and 1; [Figure 11](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f011) section B) reported good results from 6.5 s of session size onwards. This means that the response time of the prediction has been reduced from 20 s to 6.5. This is already an improvement. [Figure 11](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f011) section C shows big window sizes (1.5, 2, 2.5, 3, 3.5, 4, 4.5, and 5). These window sizes report also good results from 6.5 s window sessions onwards, varying between 0.75 and 0.9 accuracy for session sizes between 4 and 14 s. [Figure 11](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f011) section D shows window sizes of 1.5, 2, 3, 4.5, and 5 s that reach an accuracy between 0.83 and 0.92 for session sizes between 2 and 14 s. Summarizing, with small session sizes, we cannot discriminate between left- and right-hands intention; and with big session sizes a user will have to wait for a long response time.

Therefore, the best stable accuracies appear on windows sizes corresponding to 1.5, 2, 3, 4.5, and 5 s. Since, 1.5 s-window size is stable from 4 s of session size and 2 s-window size is stable from 2 s, we selected 2 s-window size as the best candidate for our DL model, which reduces to 2 s the time-response for the motor imagery classification. In particular, the accuracy of 2 s-window size, ranged from 0.83 and 0.92 approximately for session sizes between 2 and 13.5 s ( [Figure 12](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f012)). After 14 s it reaches 0.99 accuracy. This configuration—2 s-window size—maintains a balance between the time-response and an acceptable accuracy performance, because it is able to make an accurate prediction of imagery motion from 2–2.5 s of session duration.

![](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g012-550.jpg)

**Figure 12.**
Recording example of experiment 2. M1 is the mark 1, labelled to know when the participant was imaging right/left side. Averaged channel values per wave type.

With respect to the related research, we used the brain waves α, β, δ, γ, and θ through TP9, TP10, AF7, and AF8 channels as in previous results \[13\], due to the accurate classification achieved. For that reason, we discarded raw data as in \[25\] or only the gamma waves of AF7 and AF8 channels used in \[26\]. We also prevented overfitting using dropout layers, regularizers, and early stopping. Moreover, we also tested different window and session sizes configurations to find the best setup. However, more importantly, our results go one step further, we achieved to reduce the session size from 20 s to 2 s getting an acceptable accuracy between 83% and 92% also with 2 s window size (1 single window). Thus, our DL model is available to predict the correct imagery motion in a time-response lower than the related work. Although 2 s of time-response is not a real-time (immediate) response, these results are promising overcoming all of the existing previous work ( [Table 1](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-t001)).

Furthermore, the participants reported a good usability of the system during the experiment. They felt very good wearing the headband, because it is comfortable, low-intrusive, and the data were collected transparently for them.

### 4.2. Experiment 2: Validating the Response Time Reduction

In order to validate the response time reduction achieved in the previous experiment, we obtained data from all of the participants recruited; 20 recordings per participant. The main idea behind this experiment is to validate the model for motor imagery classification for the 2 s session sizes, while a participant is imaging picking up bottles during a minute, changing the hand-side every 6 s. Since we recorded the data from the Mind Monitor app, we used labelling buttons for creating labels (marks) in the recordings. Thus, we know exactly when we asked the participant to change form right to left or vice versa. We selected 6 s to change sides, in order to cover the 2 s for classification and the possible delays. These delays involve asking the participant to change sides and to manually press labelling button in the app. This could imply a latency in these two actions (see [Figure 12](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-f012)).

The number of trials consisted of 60 recordings in total (20 times 3), and every trial had 10 samples (5 for right; and 5 for left motor imagery). We created three different models, one per participant and reserved 20% of the recordings for testing (4 recordings per participant). Then, the resulting 16 recordings were split again into 80–20% for training and validation, respectively (12 for training; 4 for validation). In terms of samples, we used in total 120 samples for training the model, 40 samples for validation, and 40 samples for testing. We repeated this model creation process over 5 iterations in order to randomize the selection of recordings, and finally averaged the results of the 5 iterations.

We tested the DL pipeline for the 2 s time-response with different window sizes. The results are presented in [Table 2](https://www.mdpi.com/1424-8220/20/23/6730#sensors-20-06730-t002). The best test accuracy averaged over the three participants was 83.8% using 0.5 s window size. One participant achieved the best test accuracy of 93% (the only male), followed by the other participants with 80.5% and 78%.

![](https://pub.mdpi-res.com/img/table.png)

**Table 2.**
Validation of DL models for 2 s time-response.


These results validate our previous set of experiments, confirming that in two seconds, we are able to classify the motor imagery with an accurate value. These results are not exactly the same as in the first set of experiments, partially due to the different participants. It is well-known that the brain activity is quite personal and can change over time \[46\]. Although we can have some general patterns, neither all the persons have the same sensibility in brain activity, nor the same concentration ability \[46\]. In any case, these results overcome the related works using the Muse headband (low-cost EEG device), reducing time-response and maintaining a decent accuracy. Furthermore, our accuracy results also overcome the related works which reduce the time-response in the range of 2–4 s (these studies used high-intrusive devices). The best work \[36\] reached 93.9% accuracy (but with 4 s time-response), followed by \[39,40\] with 90.5% accuracy (3 s time-response), and \[36\] with 70% accuracy (2 s time-response). The underlined differences on the motor imagery classification among the participants should be study further with the help of brain specialists, and study the innate skills on imaging the hand-movement of each participant.

## 5\. Conclusions and Future Work

In this paper, we have explored what is the smallest response time that still obtains a competitive accuracy on the detection of motor imagery using a low-cost and low-intrusive EEG headband. We used a deep learning pipeline, based on 1D-CNN and LSTM layers, to explore the best reduction of the response time in motor imagery classification with a low-cost and low-intrusive BCI headband.

Our results showed that motor imagery classification for left and right hands, with low-cost and low-intrusive headband devices (with 4 electrodes), is feasible, accurate, and can reduce the time-response to 2 s. The proposed deep learning model architecture, based on 1D-CNN and LSTM layers, ensures an accuracy between 83% and 92% with unseen data for a time-response of 2 s or longer. These results overcome related works with intrusive and with non-intrusive EEG devices. High-intrusive EEG caps, with hundreds of electrodes, reach accuracies between 40% and 93.9% and provide a time-response of 4 s (two times slower than our architecture). Low-intrusive devices in the literature use session sizes greater than 10 s.

We have found that low-intrusive devices (headbands) can compete with high-intrusive devices in some tasks; in particular, in motor imagery for right and left hand. Although the electrodes of the headbands do not cover the primary cortex area (C3 and C4 electrodes), they cover the frontal lobe of the brain, which is related with movement control functions of the brain. Hence, the headbands could still detect movement (motor) imagery.

This proposal has the potential of increasing people’s independence, allowing them to interact with computer systems and applications without using their bodies, but just thinking or imagining the movement.

In the future, we would like to increase the sample size to enhance the accuracy, and also to apply our algorithms to other participants comparing not only the participants, but also to further study the personal responses and how they affect the personalities in the classification. Additionally, we want to compare the effect of different percentages of overlapping sliding windows. We will also explore the possibility to further reduce the response time. This is not an irrelevant task, as in real life we have to offer an immediate response, and 2 s, which is reported as the best accuracy in our experiments, could slow down the user experience. Furthermore, although the headband used in this work is low-intrusive compared to similar EEG devices, it is still awkward to wear in outdoors activities. In the future, probably other non-intrusive devices will appear, which will be suitable for outdoors activities, and we would like to study them. These next-generation devices may also have more electrodes than the Muse and located on motor cortex (maintaining the low-intrusiveness); and could improve the accuracy and response time. Furthermore, the properties of the Muse headband such as low-cost and low-intrusive contribute to democratize the adoption of these BCI wearable technologies in the health domain. In this line, another of our objectives is the recognition of activities, mental state, and emotions of the users while they are performing daily life activities and the relationship with their health status. The headband will be part of our previous e-health system based on microservices and the cloud \[42,47\], which includes other wearable sensors and applications to monitor and intervene in the healthcare of the elderly. Thus, the integration of the proposal presented in this paper with our previously designed e-health system will be able to contribute to a practical solution for healthcare systems.

## Author Contributions

Conceptualization, All authors; methodology, F.M.G.-M., and M.B.-E.; software, F.M.G.-M., and J.L.G.; validation, F.M.G.-M., and M.J.R.-F.; formal analysis, F.M.G.-M., and M.B.-E.; investigation, All authors; resources, All authors; data curation, F.M.G.-M., and M.B.-E.; visualization, F.M.G.-M.; writing—original draft preparation, F.M.G.-M.; writing—review and editing, M.B.-E., J.L.G. and M.J.R.-F.; supervision, M.J.R.-F. and M.B.-E.; project administration, J.L.G., and M.J.R.-F.; funding acquisition, All authors. All authors have read and agreed to the published version of the manuscript.

## Funding

This research work is partially funded by: the Spanish Ministry of Economy and Competitiveness (Agencia Estatal de Investigación-AEI) and the European Regional Development Funds (FEDER, UE) through the research project Ref. TIN2016-79484-R; and by the Spanish Ministry of Science and Innovation through the research project Ref. PID2019-109644RB-I00/AEI/10.13039/501100011033 and the Scholarship Program FPU Ref. FPU18/00287.

![Sensors 20 06730 i001](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-i001.png)

## Acknowledgments

We would like to thank Fernanda Lugmaña-Hidalgo for the photographs and time to participate in this work. We would also like to thank the participants from University of Granada (Spain) for their wiliness of taking part in this study.

## Conflicts of Interest

The authors declare no conflict of interest.

## Abbreviation

|     |     |
| --- | --- |
| AFX | position of an electrode in BCI, with number X |
| BCI | brain computer interfaces |
| CNN | convolutional neural network |
| DL | deep learning |
| EEG | electroencephalography |
| Fpz | reference electrode in BCI |
| LR | logistic regression |
| LSTM | long short-term memory |
| ML | machine learning |
| NN | neural network |
| RNN | recurrent neural network |
| SDK | software development kits |
| SVM | support vector machines |
| TPX | position of an electrode in BCI, with number X |

## References

01. Dunn, J.; Runge, R.; Snyder, M. Wearables and the medical revolution. Per. Med. **2018**, 15, 429–448. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Wearables+and+the+medical+revolution&author=Dunn,+J.&author=Runge,+R.&author=Snyder,+M.&publication_year=2018&journal=Per.+Med.&volume=15&pages=429%E2%80%93448&doi=10.2217/pme-2018-0044&pmid=30259801)\] \[ [CrossRef](https://doi.org/10.2217/pme-2018-0044)\] \[ [Scilit](https://www.scilit.com/publications/2e5813e45f24956dec0368ddaed52dd5)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/30259801)\]
02. Aggravi, M.; Salvietti, G.; Prattichizzo, D. Haptic assistive bracelets for blind skier guidance. In Proceedings of the 7th Augmented Human International Conference 2016 on–AH ’16, Geneva, Switzerland, 25–27 February 2016; pp. 1–4. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Haptic+assistive+bracelets+for+blind+skier+guidance&conference=Proceedings+of+the+7th+Augmented+Human+International+Conference+2016+on%E2%80%93AH+%E2%80%9916&author=Aggravi,+M.&author=Salvietti,+G.&author=Prattichizzo,+D.&publication_year=2016&pages=1%E2%80%934)\]
03. Majumder, S.; Mondal, T.; Deen, M. Wearable sensors for remote health monitoring. Sensors **2017**, 17, 130\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Wearable+sensors+for+remote+health+monitoring&author=Majumder,+S.&author=Mondal,+T.&author=Deen,+M.&publication_year=2017&journal=Sensors&volume=17&pages=130&doi=10.3390/s17010130&pmid=28085085)\] \[ [CrossRef](https://doi.org/10.3390/s17010130)\] \[ [Scilit](https://www.scilit.com/publications/923a99b0cb77a3a8dada7f8729b81788)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/28085085)\]
04. Elsaleh, T.; Enshaeifar, S.; Rezvani, R.; Acton, S.T.; Janeiko, V.; Bermudez-Edo, M. IoT-Stream: A lightweight ontology for internet of Things data streams and Its USE with data analytics and event Detection SERVICES. Sensors **2020**, 20, 953\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=IoT-Stream:+A+lightweight+ontology+for+internet+of+Things+data+streams+and+Its+USE+with+data+analytics+and+event+Detection+SERVICES&author=Elsaleh,+T.&author=Enshaeifar,+S.&author=Rezvani,+R.&author=Acton,+S.T.&author=Janeiko,+V.&author=Bermudez-Edo,+M.&publication_year=2020&journal=Sensors&volume=20&pages=953&doi=10.3390/s20040953)\] \[ [CrossRef](https://doi.org/10.3390/s20040953)\] \[ [Scilit](https://www.scilit.com/publications/0a30af6b1f8fdf2fcb8c1ff72aa18d33)\]
05. Enshaeifar, S.; Zoha, A.; Markides, A.; Skillman, S.; Acton, S.T.; Elsaleh, T.; Hassanpour, M.; Ahrabian, A.; Kenny, M.; Klein, S.; et al. Health management and pattern analysis of daily living activities of people with dementia using in-home sensors and machine learning techniques. PLoS ONE **2018**, 13, e0195605. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Health+management+and+pattern+analysis+of+daily+living+activities+of+people+with+dementia+using+in-home+sensors+and+machine+learning+techniques&author=Enshaeifar,+S.&author=Zoha,+A.&author=Markides,+A.&author=Skillman,+S.&author=Acton,+S.T.&author=Elsaleh,+T.&author=Hassanpour,+M.&author=Ahrabian,+A.&author=Kenny,+M.&author=Klein,+S.&author=et+al.&publication_year=2018&journal=PLoS+ONE&volume=13&pages=e0195605&doi=10.1371/journal.pone.0195605&pmid=29723236)\] \[ [CrossRef](https://doi.org/10.1371/journal.pone.0195605)\] \[ [Scilit](https://www.scilit.com/publications/8cd4603d74ddb1d3489107a695c8256b)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/29723236)\]
06. Fico, G.; Montalva, J.-B.; Medrano, A.; Liappas, N.; Mata-Díaz, A.; Cea, G.; Arredondo, M.T. Co-creating with consumers and stakeholders to understand the benefit of internet of things in smart living environments for ageing well: The approach adopted in the Madrid Deployment Site of the ACTIVAGE Large Scale Pilot. In IFMBE Proceedings; Springer: Singapore, 2018; pp. 1089–1092. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Co-creating+with+consumers+and+stakeholders+to+understand+the+benefit+of+internet+of+things+in+smart+living+environments+for+ageing+well:+The+approach+adopted+in+the+Madrid+Deployment+Site+of+the+ACTIVAGE+Large+Scale+Pilot&author=Fico,+G.&author=Montalva,+J.-B.&author=Medrano,+A.&author=Liappas,+N.&author=Mata-D%C3%ADaz,+A.&author=Cea,+G.&author=Arredondo,+M.T.&publication_year=2018&pages=1089%E2%80%931092)\]
07. Greene, B.R.; McManus, K.; Redmond, S.J.; Caulfield, B.; Quinn, C.C. Digital assessment of falls risk, frailty, and mobility impairment using wearable sensors. Npj Digit. Med. **2019**, 2, 1–7. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Digital+assessment+of+falls+risk,+frailty,+and+mobility+impairment+using+wearable+sensors&author=Greene,+B.R.&author=McManus,+K.&author=Redmond,+S.J.&author=Caulfield,+B.&author=Quinn,+C.C.&publication_year=2019&journal=Npj+Digit.+Med.&volume=2&pages=1%E2%80%937&doi=10.1038/s41746-019-0204-z)\] \[ [CrossRef](https://doi.org/10.1038/s41746-019-0204-z)\] \[ [Scilit](https://www.scilit.com/publications/fdee50519f6f278d8f01578f3e8adb7f)\]
08. Zhang, X.; Yao, L.; Huang, C.; Sheng, Q.Z.; Wang, X. Intent recognition in smart living Through DEEP recurrent neural networks. In Proceedings of the International Conference on Neural Information Processing, Guangzhou, China, 14–18 November 2017; pp. 748–758. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Intent+recognition+in+smart+living+Through+DEEP+recurrent+neural+networks&conference=Proceedings+of+the+International+Conference+on+Neural+Information+Processing&author=Zhang,+X.&author=Yao,+L.&author=Huang,+C.&author=Sheng,+Q.Z.&author=Wang,+X.&publication_year=2017&pages=748%E2%80%93758)\]
09. Zhang, X.; Yao, L.; Wang, X.; Monaghan, J.; Mcalpine, D.; Zhang, Y. A Survey on deep learning based brain Computer INTERFACE: Recent advances and New frontiers. arXiv **2019**, arXiv:physics/0402096. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=A+Survey+on+deep+learning+based+brain+Computer+INTERFACE:+Recent+advances+and+New+frontiers&author=Zhang,+X.&author=Yao,+L.&author=Wang,+X.&author=Monaghan,+J.&author=Mcalpine,+D.&author=Zhang,+Y.&publication_year=2019&journal=arXiv)\]
10. Nicolas-Alonso, L.F.; Gomez-Gil, J. Brain computer interfaces–A review. Sensors **2012**, 12, 1211–1279. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Brain+computer+interfaces%E2%80%93A+review&author=Nicolas-Alonso,+L.F.&author=Gomez-Gil,+J.&publication_year=2012&journal=Sensors&volume=12&pages=1211%E2%80%931279&doi=10.3390/s120201211)\] \[ [CrossRef](https://doi.org/10.3390/s120201211)\] \[ [Scilit](https://www.scilit.com/publications/cee850b8d44d82ccca6ba3bcb00e2747)\]
11. InteraXon Muse 2: Brain Sensing Headband–Technology Enhanced Meditatiomn. Available online: [https://choosemuse.com/muse-2/](https://choosemuse.com/muse-2/) (accessed on 27 January 2020).
12. Jurcak, V.; Tsuzuki, D.; Dan, I. 10/20, 10/10, and 10/5 systems revisited: Their validity as relative head-surface-based positioning systems. Neuroimage **2007**, 34, 1600–1611. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=10/20,+10/10,+and+10/5+systems+revisited:+Their+validity+as+relative+head-surface-based+positioning+systems&author=Jurcak,+V.&author=Tsuzuki,+D.&author=Dan,+I.&publication_year=2007&journal=Neuroimage&volume=34&pages=1600%E2%80%931611&doi=10.1016/j.neuroimage.2006.09.024)\] \[ [CrossRef](https://doi.org/10.1016/j.neuroimage.2006.09.024)\] \[ [Scilit](https://www.scilit.com/publications/39d0632d0cee79f2e9f14e6804e82ed2)\]
13. Garcia-Moreno, F.M.; Bermudez-Edo, M.; Rodriguez-Fortiz, M.J.; Garrido, J.L. A CNN-LSTM deep Learning classifier for motor imagery EEG detection using a low-invasive and low-Cost BCI headband. In Proceedings of the 16th International Conference on Intelligent Environments (IE), Madrid, Spain, 20–23 July 2020; pp. 84–91. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=A+CNN-LSTM+deep+Learning+classifier+for+motor+imagery+EEG+detection+using+a+low-invasive+and+low-Cost+BCI+headband&conference=Proceedings+of+the+16th+International+Conference+on+Intelligent+Environments+(IE)&author=Garcia-Moreno,+F.M.&author=Bermudez-Edo,+M.&author=Rodriguez-Fortiz,+M.J.&author=Garrido,+J.L.&publication_year=2020&pages=84%E2%80%9391)\]
14. Bermudez-Edo, M.; Barnaghi, P. Spatio-temporal analysis for smart city data. In Proceedings of the Companion of the The Web Conference 2018 on The Web Conference 2018–WWW ’18, Lyon, France, 23–27 April 2018. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Spatio-temporal+analysis+for+smart+city+data&conference=Proceedings+of+the+Companion+of+the+The+Web+Conference+2018+on+The+Web+Conference+2018%E2%80%93WWW+%E2%80%9918&author=Bermudez-Edo,+M.&author=Barnaghi,+P.&publication_year=2018)\]
15. LeCun, Y.; Bengio, Y.; Hinton, G. Deep learning. Nature **2015**, 521, 436–444. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Deep+learning&author=LeCun,+Y.&author=Bengio,+Y.&author=Hinton,+G.&publication_year=2015&journal=Nature&volume=521&pages=436%E2%80%93444&doi=10.1038/nature14539)\] \[ [CrossRef](https://doi.org/10.1038/nature14539)\] \[ [Scilit](https://www.scilit.com/publications/111feb2b4ea19a54c91a18bb4776b9b0)\]
16. Ngiam, J.; Khosla, A.; Kim, M.; Nam, J.; Lee, H.; Ng, A.Y. Multimodal deep learning. In Proceedings of the 28th International Conference on Machine Learning, ICML 2011, Bellevue, WA, USA, 28 June–2 July 2011. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Multimodal+deep+learning&conference=Proceedings+of+the+28th+International+Conference+on+Machine+Learning,+ICML+2011&author=Ngiam,+J.&author=Khosla,+A.&author=Kim,+M.&author=Nam,+J.&author=Lee,+H.&author=Ng,+A.Y.&publication_year=2011)\]
17. Ravi, D.; Wong, C.; Deligianni, F.; Berthelot, M.; Andreu-Perez, J.; Lo, B.; Yang, G.-Z. Deep learning for health informatics. IEEE J. Biomed. Health Inf. **2017**, 21, 4–21. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Deep+learning+for+health+informatics&author=Ravi,+D.&author=Wong,+C.&author=Deligianni,+F.&author=Berthelot,+M.&author=Andreu-Perez,+J.&author=Lo,+B.&author=Yang,+G.-Z.&publication_year=2017&journal=IEEE+J.+Biomed.+Health+Inf.&volume=21&pages=4%E2%80%9321&doi=10.1109/JBHI.2016.2636665)\] \[ [CrossRef](https://doi.org/10.1109/JBHI.2016.2636665)\] \[ [Scilit](https://www.scilit.com/publications/67dc30f8a93743fe092deb853e4d8fca)\]
18. Roy, Y.; Banville, H.; Albuquerque, I.; Gramfort, A.; Falk, T.H.; Faubert, J. Deep learning-based electroencephalography analysis: A systematic review. J. Neural Eng. **2019**, 16, 051001\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Deep+learning-based+electroencephalography+analysis:+A+systematic+review&author=Roy,+Y.&author=Banville,+H.&author=Albuquerque,+I.&author=Gramfort,+A.&author=Falk,+T.H.&author=Faubert,+J.&publication_year=2019&journal=J.+Neural+Eng.&volume=16&pages=051001&doi=10.1088/1741-2552/ab260c&pmid=31151119)\] \[ [CrossRef](https://doi.org/10.1088/1741-2552/ab260c)\] \[ [Scilit](https://www.scilit.com/publications/7cc8dc9be42220d935baaa1db77559d7)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/31151119)\]
19. Ramadan, R.A.; Vasilakos, A.V. Brain computer interface: Control signals review. Neurocomputing **2017**, 223, 26–44. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Brain+computer+interface:+Control+signals+review&author=Ramadan,+R.A.&author=Vasilakos,+A.V.&publication_year=2017&journal=Neurocomputing&volume=223&pages=26%E2%80%9344&doi=10.1016/j.neucom.2016.10.024)\] \[ [CrossRef](https://doi.org/10.1016/j.neucom.2016.10.024)\] \[ [Scilit](https://www.scilit.com/publications/b9653b2ac50692bd5dd8fee57d5e1082)\]
20. Bird, J.J.; Faria, D.R.; Manso, L.J.; Ekárt, A.; Buckingham, C.D. A deep evolutionary approach to bioinspired classifier optimisation for brain-machine interaction. Complexity **2019**, 2019, 4316548\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=A+deep+evolutionary+approach+to+bioinspired+classifier+optimisation+for+brain-machine+interaction&author=Bird,+J.J.&author=Faria,+D.R.&author=Manso,+L.J.&author=Ek%C3%A1rt,+A.&author=Buckingham,+C.D.&publication_year=2019&journal=Complexity&volume=2019&pages=4316548&doi=10.1155/2019/4316548)\] \[ [CrossRef](https://doi.org/10.1155/2019/4316548)\] \[ [Scilit](https://www.scilit.com/publications/8f1c9a9b415e71de3438e848c5147c73)\]
21. Lotte, F. Signal processing approaches to minimize or suppress calibration time in oscillatory activity-based brain–computer interfaces. Proc. IEEE **2015**, 103, 871–890. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Signal+processing+approaches+to+minimize+or+suppress+calibration+time+in+oscillatory+activity-based+brain%E2%80%93computer+interfaces&author=Lotte,+F.&publication_year=2015&journal=Proc.+IEEE&volume=103&pages=871%E2%80%93890&doi=10.1109/JPROC.2015.2404941)\] \[ [CrossRef](https://doi.org/10.1109/JPROC.2015.2404941)\] \[ [Scilit](https://www.scilit.com/publications/73a98da2955fb4903d478a6dbdfb9cb3)\]
22. Wiechert, G.; Triff, M.; Liu, Z.; Yin, Z.; Zhao, S.; Zhong, Z.; Zhaou, R.; Lingras, P. Identifying users and activities with cognitive signal processing from a wearable headband. In Proceedings of the IEEE 15th International Conference on Cognitive Informatics & Cognitive Computing (ICCI\*CC), Palo Alto, CA, USA, 8 August 2016; pp. 129–136. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Identifying+users+and+activities+with+cognitive+signal+processing+from+a+wearable+headband&conference=Proceedings+of+the+IEEE+15th+International+Conference+on+Cognitive+Informatics+&+Cognitive+Computing+(ICCI*CC)&author=Wiechert,+G.&author=Triff,+M.&author=Liu,+Z.&author=Yin,+Z.&author=Zhao,+S.&author=Zhong,+Z.&author=Zhaou,+R.&author=Lingras,+P.&publication_year=2016&pages=129%E2%80%93136)\]
23. Salehzadeh, A.; Calitz, A.P.; Greyling, J. Human activity recognition using deep electroencephalography learning. Biomed. Signal Process. Control **2020**, 62, 102094\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Human+activity+recognition+using+deep+electroencephalography+learning&author=Salehzadeh,+A.&author=Calitz,+A.P.&author=Greyling,+J.&publication_year=2020&journal=Biomed.+Signal+Process.+Control&volume=62&pages=102094&doi=10.1016/j.bspc.2020.102094)\] \[ [CrossRef](https://doi.org/10.1016/j.bspc.2020.102094)\] \[ [Scilit](https://www.scilit.com/publications/4aacf712eca3d0843ed1cf29e778180d)\]
24. Zhao, D.; MacDonald, S.; Gaudi, T.; Uribe-Quevedo, A.; Martin, M.V.; Kapralos, B. Facial expression detection employing a brain computer interface. In Proceedings of the 9th International Conference on Information, Intelligence, Systems and Applications (IISA), Zakynthos, Greece, 23–25 July 2018; pp. 1–2. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Facial+expression+detection+employing+a+brain+computer+interface&conference=Proceedings+of+the+9th+International+Conference+on+Information,+Intelligence,+Systems+and+Applications+(IISA)&author=Zhao,+D.&author=MacDonald,+S.&author=Gaudi,+T.&author=Uribe-Quevedo,+A.&author=Martin,+M.V.&author=Kapralos,+B.&publication_year=2018&pages=1%E2%80%932)\]
25. Rodriguez, P.I.; Mejia, J.; Mederos, B.; Moreno, N.E.; Mendoza, V.M. Acquisition, analysis and classification of EEG signals for control design. arXiv **2018**, arXiv:physics/0402096. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Acquisition,+analysis+and+classification+of+EEG+signals+for+control+design&author=Rodriguez,+P.I.&author=Mejia,+J.&author=Mederos,+B.&author=Moreno,+N.E.&author=Mendoza,+V.M.&publication_year=2018&journal=arXiv)\]
26. Li, Z.; Xu, J.; Zhu, T. Recognition of Brain Waves of Left and Right Hand Movement Imagery with Portable Electroencephalographs. arXiv **2015**, arXiv:physics/0402096. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Recognition+of+Brain+Waves+of+Left+and+Right+Hand+Movement+Imagery+with+Portable+Electroencephalographs&author=Li,+Z.&author=Xu,+J.&author=Zhu,+T.&publication_year=2015&journal=arXiv)\]
27. Zhang, D.; Yao, L.; Zhang, X.; Wang, S.; Chen, W.; Boots, R. EEG-based intention recognition from spatio-temporal representations via Cascade and parallel convolutional Recurrent neural networks. arXiv **2017**, arXiv:physics/0402096. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=EEG-based+intention+recognition+from+spatio-temporal+representations+via+Cascade+and+parallel+convolutional+Recurrent+neural+networks&author=Zhang,+D.&author=Yao,+L.&author=Zhang,+X.&author=Wang,+S.&author=Chen,+W.&author=Boots,+R.&publication_year=2017&journal=arXiv)\]
28. Chen, W.; Wang, S.; Zhang, X.; Yao, L.; Yue, L.; Qian, B.; Li, X. EEG-based motion intention recognition via multi-task RNNs. In Proceedings of the 2018 SIAM International Conference on Data Mining, San Diego, CA, USA, 3–5 May 2018; pp. 279–287. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=EEG-based+motion+intention+recognition+via+multi-task+RNNs&conference=Proceedings+of+the+2018+SIAM+International+Conference+on+Data+Mining&author=Chen,+W.&author=Wang,+S.&author=Zhang,+X.&author=Yao,+L.&author=Yue,+L.&author=Qian,+B.&author=Li,+X.&publication_year=2018&pages=279%E2%80%93287)\]
29. Kaya, M.; Binli, M.K.; Ozbay, E.; Yanar, H.; Mishchenko, Y. A large electroencephalographic motor imagery dataset for electroencephalographic brain computer interfaces. Sci. Data **2018**, 5, 180211\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=A+large+electroencephalographic+motor+imagery+dataset+for+electroencephalographic+brain+computer+interfaces&author=Kaya,+M.&author=Binli,+M.K.&author=Ozbay,+E.&author=Yanar,+H.&author=Mishchenko,+Y.&publication_year=2018&journal=Sci.+Data&volume=5&pages=180211&doi=10.1038/sdata.2018.211)\] \[ [CrossRef](https://doi.org/10.1038/sdata.2018.211)\] \[ [Scilit](https://www.scilit.com/publications/03fff6353944ea0ef26a54d9d95ef7f0)\]
30. Brunner, C.; Leeb, R.; Müller-Putz, G.R.; Schlögl, A.; Pfurtscheller, G. BCI Competition IV 2008–Graz Data Set A. Available online: [http://www.bbci.de/competition/iv/desc\_2a.pdf](http://www.bbci.de/competition/iv/desc_2a.pdf) (accessed on 24 November 2020).
31. Brunner, C.; Leeb, R.; Müller-Putz, G.R.; Schlögl, A.; Pfurtscheller, G. BCI Competition 2008–Graz Data Set B. Available online: [http://www.bbci.de/competition/iv/desc\_2b.pdf](http://www.bbci.de/competition/iv/desc_2b.pdf) (accessed on 24 November 2020).
32. Bhattacharyya, S.; Khasnobish, A.; Konar, A.; Tibarewala, D.N.; Nagar, A.K. Performance analysis of left/right hand movement classification from EEG signal by intelligent algorithms. In Proceedings of the IEEE Symposium on Computational Intelligence, Cognitive Algorithms, Mind, and Brain (CCMB), Paris, France, 11–15 April 2011; pp. 1–8. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Performance+analysis+of+left/right+hand+movement+classification+from+EEG+signal+by+intelligent+algorithms&conference=Proceedings+of+the+IEEE+Symposium+on+Computational+Intelligence,+Cognitive+Algorithms,+Mind,+and+Brain+(CCMB)&author=Bhattacharyya,+S.&author=Khasnobish,+A.&author=Konar,+A.&author=Tibarewala,+D.N.&author=Nagar,+A.K.&publication_year=2011&pages=1%E2%80%938)\]
33. Tang, Z.; Li, C.; Sun, S. Single-trial EEG classification of motor imagery using deep convolutional neural networks. Optik **2017**, 130, 11–18. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Single-trial+EEG+classification+of+motor+imagery+using+deep+convolutional+neural+networks&author=Tang,+Z.&author=Li,+C.&author=Sun,+S.&publication_year=2017&journal=Optik&volume=130&pages=11%E2%80%9318&doi=10.1016/j.ijleo.2016.10.117)\] \[ [CrossRef](https://doi.org/10.1016/j.ijleo.2016.10.117)\] \[ [Scilit](https://www.scilit.com/publications/7d3c80b089c481736d79af1bc1e25367)\]
34. Tabar, Y.R.; Halici, U. A novel deep learning approach for classification of EEG motor imagery signals. J. Neural Eng. **2017**, 14, 016003\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=A+novel+deep+learning+approach+for+classification+of+EEG+motor+imagery+signals&author=Tabar,+Y.R.&author=Halici,+U.&publication_year=2017&journal=J.+Neural+Eng.&volume=14&pages=016003&doi=10.1088/1741-2560/14/1/016003&pmid=27900952)\] \[ [CrossRef](https://doi.org/10.1088/1741-2560/14/1/016003)\] \[ [Scilit](https://www.scilit.com/publications/d782a5dde2cc9ccbfa3925c1387b6685)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/27900952)\]
35. Wang, P.; Jiang, A.; Liu, X.; Shang, J.; Zhang, L. LSTM-based EEG classification in motor imagery tasks. IEEE Trans. Neural Syst. Rehabil. Eng. **2018**, 26, 2086–2095. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=LSTM-based+EEG+classification+in+motor+imagery+tasks&author=Wang,+P.&author=Jiang,+A.&author=Liu,+X.&author=Shang,+J.&author=Zhang,+L.&publication_year=2018&journal=IEEE+Trans.+Neural+Syst.+Rehabil.+Eng.&volume=26&pages=2086%E2%80%932095&doi=10.1109/TNSRE.2018.2876129)\] \[ [CrossRef](https://doi.org/10.1109/TNSRE.2018.2876129)\] \[ [Scilit](https://www.scilit.com/publications/14940464a483aaf20bd34ed681a4851e)\]
36. Schirrmeister, R.T.; Springenberg, J.T.; Fiederer, L.D.J.; Glasstetter, M.; Eggensperger, K.; Tangermann, M.; Hutter, F.; Burgard, W.; Ball, T. Deep learning with convolutional neural networks for EEG decoding and visualization. Hum. Brain Mapp. **2017**, 38, 5391–5420. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Deep+learning+with+convolutional+neural+networks+for+EEG+decoding+and+visualization&author=Schirrmeister,+R.T.&author=Springenberg,+J.T.&author=Fiederer,+L.D.J.&author=Glasstetter,+M.&author=Eggensperger,+K.&author=Tangermann,+M.&author=Hutter,+F.&author=Burgard,+W.&author=Ball,+T.&publication_year=2017&journal=Hum.+Brain+Mapp.&volume=38&pages=5391%E2%80%935420&doi=10.1002/hbm.23730&pmid=28782865)\] \[ [CrossRef](https://doi.org/10.1002/hbm.23730)\] \[ [Scilit](https://www.scilit.com/publications/8673748bbf714b63439dbe00c4b23867)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/28782865)\]
37. Ha, K.-W.; Jeong, J.-W. Motor imagery EEG classification using capsule networks. Sensors **2019**, 19, 2854\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Motor+imagery+EEG+classification+using+capsule+networks&author=Ha,+K.-W.&author=Jeong,+J.-W.&publication_year=2019&journal=Sensors&volume=19&pages=2854&doi=10.3390/s19132854&pmid=31252557)\] \[ [CrossRef](https://doi.org/10.3390/s19132854)\] \[ [Scilit](https://www.scilit.com/publications/d829a14c3ab86ae0af41d53545dd946c)\] \[ [PubMed](https://www.ncbi.nlm.nih.gov/pubmed/31252557)\]
38. Lawhern, V.J.; Solon, A.J.; Waytowich, N.R.; Gordon, S.M.; Hung, C.P.; Lance, B.J. EEGNet: A compact convolutional neural network for EEG-based brain–computer interfaces. J. Neural Eng. **2018**, 15, 056013\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=EEGNet:+A+compact+convolutional+neural+network+for+EEG-based+brain%E2%80%93computer+interfaces&author=Lawhern,+V.J.&author=Solon,+A.J.&author=Waytowich,+N.R.&author=Gordon,+S.M.&author=Hung,+C.P.&author=Lance,+B.J.&publication_year=2018&journal=J.+Neural+Eng.&volume=15&pages=056013&doi=10.1088/1741-2552/aace8c)\] \[ [CrossRef](https://doi.org/10.1088/1741-2552/aace8c)\] \[ [Scilit](https://www.scilit.com/publications/f7c7cfffaa99f1d9c89fa4faa0440fcc)\]
39. Blankertz, B.; Dornhege, G.; Krauledat, M.; Muller, K.-R.; Kunzmann, V.; Losch, F.; Curio, G. The Berlin brain–computer interface: EEG-based communication without subject training. IEEE Trans. Neural Syst. Rehabil. Eng. **2006**, 14, 147–152. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=The+Berlin+brain%E2%80%93computer+interface:+EEG-based+communication+without+subject+training&author=Blankertz,+B.&author=Dornhege,+G.&author=Krauledat,+M.&author=Muller,+K.-R.&author=Kunzmann,+V.&author=Losch,+F.&author=Curio,+G.&publication_year=2006&journal=IEEE+Trans.+Neural+Syst.+Rehabil.+Eng.&volume=14&pages=147%E2%80%93152&doi=10.1109/TNSRE.2006.875557)\] \[ [CrossRef](https://doi.org/10.1109/TNSRE.2006.875557)\]
40. Tomioka, R.; Aihara, K.; Müller, K.-R. Logistic Regression for Single Trial EEG Classification. In Proceedings of the Twentieth Annual Conference on Neural Information Processing Systems, Vancouver, BC, Canada, 4–7 December 2006; pp. 1377–1384. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Logistic+Regression+for+Single+Trial+EEG+Classification&conference=Proceedings+of+the+Twentieth+Annual+Conference+on+Neural+Information+Processing+Systems&author=Tomioka,+R.&author=Aihara,+K.&author=M%C3%BCller,+K.-R.&publication_year=2006&pages=1377%E2%80%931384)\]
41. Schmidt, R.F.; Thews, G. Human Phys.; Springer: Berlin/Heidelberg, Germany, 1989. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Human+Phys.&author=Schmidt,+R.F.&author=Thews,+G.&publication_year=1989)\]
42. Garcia-Moreno, F.M.; Bermudez-Edo, M.; Garrido, J.L.; Rodríguez-García, E.; Pérez-Mármol, J.M.; Rodríguez-Fórtiz, M.J. A microservices e-Health system for ecological frailty assessment using wearables. Sensors **2020**, 20, 3427\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=A+microservices+e-Health+system+for+ecological+frailty+assessment+using+wearables&author=Garcia-Moreno,+F.M.&author=Bermudez-Edo,+M.&author=Garrido,+J.L.&author=Rodr%C3%ADguez-Garc%C3%ADa,+E.&author=P%C3%A9rez-M%C3%A1rmol,+J.M.&author=Rodr%C3%ADguez-F%C3%B3rtiz,+M.J.&publication_year=2020&journal=Sensors&volume=20&pages=3427&doi=10.3390/s20123427)\] \[ [CrossRef](https://doi.org/10.3390/s20123427)\] \[ [Scilit](https://www.scilit.com/publications/0555ce06bfac360721d7d780b0a6b0f8)\]
43. Bermudez-Edo, M.; Barnaghi, P.; Moessner, K. Analysing real world data streams with spatio-temporal correlations: Entropy vs. Pearson correlation. Autom. Constr. **2018**, 88, 87–100. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Analysing+real+world+data+streams+with+spatio-temporal+correlations:+Entropy+vs.+Pearson+correlation&author=Bermudez-Edo,+M.&author=Barnaghi,+P.&author=Moessner,+K.&publication_year=2018&journal=Autom.+Constr.&volume=88&pages=87%E2%80%93100&doi=10.1016/j.autcon.2017.12.036)\] \[ [CrossRef](https://doi.org/10.1016/j.autcon.2017.12.036)\] \[ [Scilit](https://www.scilit.com/publications/ea1547861b785e5d7c9401d1060cd5e0)\]
44. Pereyra, G.; Tucker, G.; Chorowski, J.; Kaiser, Ł.; Hinton, G. Regularizing neural networks by penalizing confident output distributions. In Proceedings of the 5th International Conference on Learning Representations (ICLR 2017), Toulon, France, 24–26 April 2017. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Regularizing+neural+networks+by+penalizing+confident+output+distributions&conference=Proceedings+of+the+5th+International+Conference+on+Learning+Representations+(ICLR+2017)&author=Pereyra,+G.&author=Tucker,+G.&author=Chorowski,+J.&author=Kaiser,+%C5%81.&author=Hinton,+G.&publication_year=2017)\]
45. Chollet, F. Others Keras. Available online: [https://keras.io](https://keras.io/) (accessed on 24 November 2020).
46. Lebedev, A.V.; Kaelen, M.; Lövdén, M.; Nilsson, J.; Feilding, A.; Nutt, D.J.; Carhart-Harris, R.L. LSD-induced entropic brain activity predicts subsequent personality change. Hum. Brain Mapp. **2016**, 37, 3203–3213. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=LSD-induced+entropic+brain+activity+predicts+subsequent+personality+change&author=Lebedev,+A.V.&author=Kaelen,+M.&author=L%C3%B6vd%C3%A9n,+M.&author=Nilsson,+J.&author=Feilding,+A.&author=Nutt,+D.J.&author=Carhart-Harris,+R.L.&publication_year=2016&journal=Hum.+Brain+Mapp.&volume=37&pages=3203%E2%80%933213&doi=10.1002/hbm.23234)\] \[ [CrossRef](https://doi.org/10.1002/hbm.23234)\] \[ [Scilit](https://www.scilit.com/publications/e4a379797e2e9b5e89464e71bc65fecb)\]
47. García-Moreno, F.M.; Rodríguez-García, E.; Rodríguez-Fórtizm, M.; Garrido, J.L.; Bermúdez-Edo, M.; Villaverde-Gutiérrez, C.; Pérez-Mármol, J.M. Designing a smart mobile health system for ecological frailty assessment in elderly. Proceedings **2019**, 31, 41\. \[ [Google Scholar](https://scholar.google.com/scholar_lookup?title=Designing+a+smart+mobile+health+system+for+ecological+frailty+assessment+in+elderly&author=Garc%C3%ADa-Moreno,+F.M.&author=Rodr%C3%ADguez-Garc%C3%ADa,+E.&author=Rodr%C3%ADguez-F%C3%B3rtizm,+M.&author=Garrido,+J.L.&author=Berm%C3%BAdez-Edo,+M.&author=Villaverde-Guti%C3%A9rrez,+C.&author=P%C3%A9rez-M%C3%A1rmol,+J.M.&publication_year=2019&journal=Proceedings&volume=31&pages=41&doi=10.3390/proceedings2019031041)\] \[ [CrossRef](https://doi.org/10.3390/proceedings2019031041)\] \[ [Scilit](https://www.scilit.com/publications/6bb2a23fdda6077d5b7d9a0e28ee95af)\]

![Sensors 20 06730 g001](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g001-550.jpg)

**Figure 1.**
Differences between traditional EEG devices and wearable EEG headbands.

![Sensors 20 06730 g002](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g002-550.jpg)

**Figure 2.**
A participant wearing the low-intrusive EEG headband.

![Sensors 20 06730 g003](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g003-550.jpg)

**Figure 3.**
Long short-term memory (LSTM) network diagram.

![Sensors 20 06730 g004](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g004-550.jpg)

**Figure 4.**
Deep learning pipeline: data acquisition, preprocessing, and deep learning architecture.

![Sensors 20 06730 g005](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g005-550.jpg)

**Figure 5.**
Muse electrodes position and brain functions.

![Sensors 20 06730 g006](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g006-550.jpg)

**Figure 6.**
Sample of raw EEG signal data through the four Muse channels.

![Sensors 20 06730 g007](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g007-550.jpg)

**Figure 7.**
Sample of a participant’s EEG signal for the five waves per channel. The left figure shows the brain waves for left-hand motor imagery and the right figure shows the brain waves for right hand motor imagery.

![Sensors 20 06730 g008](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g008-550.jpg)

**Figure 8.**
Construction of vector windowed input for a 20-session size applying 50% overlapping of sliding windows. ( **A**) Data from one participant with the 20 brain waves (5 waves per each of the 4 channels—AF7, AF8, TP9 and TP10) before segmentation in windows. ( **B**) Detailed vector values of a single window and the final vector, calculated as the arithmetic mean of the window vectors.

![Sensors 20 06730 g009](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g009-550.jpg)

**Figure 9.**
DL Architecture proposed based on 1-dimensional convolutional neural network (1D-CNN) and long short-term memory (LSTM) layers.

![Sensors 20 06730 g010](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g010-550.jpg)

**Figure 10.**
Examples of two noisy signals. ( **Left**) Recordings do not show any variation of the signals, possibly due to wrong contact with the skin. ( **Right**) Some signals with outliers in Delta TP9/TP10.

![Sensors 20 06730 g011](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g011-550.jpg)

**Figure 11.**
Test accuracy curves for different window sizes. ( **A**) Unstable accuracies for very little window sizes. ( **B**) Stable accuracies from 6.5 s session size. ( **C**) Some stable window sizes from 4 s session size. ( **D**) Best stable window sizes between 2 and 4 s of session size.

![Sensors 20 06730 g012](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g012-550.jpg)

**Figure 12.**
Recording example of experiment 2. M1 is the mark 1, labelled to know when the participant was imaging right/left side. Averaged channel values per wave type.

![](https://pub.mdpi-res.com/img/table.png)

**Table 1.**
Review of previous works about motor imagery using machine learning.


![](https://pub.mdpi-res.com/img/table.png)

**Table 2.**
Validation of DL models for 2 s time-response.


|     |     |
| --- | --- |
|  | **Publisher’s Note:** MDPI stays neutral with regard to jurisdictional claims in published maps and institutional affiliations. |

© 2020 by the authors. Licensee MDPI, Basel, Switzerland. This article is an open access article distributed under the terms and conditions of the Creative Commons Attribution (CC BY) license ( [http://creativecommons.org/licenses/by/4.0/](http://creativecommons.org/licenses/by/4.0/)).

## Article Metrics

Citations

- [Google Scholar](https://scholar.google.com/scholar_lookup?title=Reducing+Response+Time+in+Motor+Imagery+Using+A+Headband+and+Deep+Learning&volume=20&doi=10.3390%2Fs20236730&journal=Sensors&publication_year=2020&author=Francisco+M.+Garcia-Moreno&author=Maria+Bermudez-Edo&author=Jos%C3%A9+Luis+Garrido&author=Mar%C3%ADa+Jos%C3%A9+Rodr%C3%ADguez-F%C3%B3rtiz)


16

[Scopus](https://www.scopus.com/inward/citedby.uri?partnerID=HzOxMe3b&scp=85096577566&origin=inward)

9

[Web of Science](https://www.webofscience.com/api/gateway?GWVersion=2&SrcApp=PARTNER_APP&SrcAuth=LinksAMR&KeyUT=WOS:000598009500001&DestLinkType=FullRecord&DestApp=ALL_WOS&UsrCustomerID=7e717b028bc90856e7c55c7029afc773)

6

[ADS (Astrophysics Data System)/SciX (Science Explorer)](https://ui.adsabs.harvard.edu/#abs/2020Senso..20.6730G/citations)

3

[PubMed](https://www.ncbi.nlm.nih.gov/pubmed?linkname=pubmed_pubmed_citedin&from_uid=33255578)

3

[PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7728142/citedby/)

15

Crossref

### Article Access Statistics

[Journal Statistics](https://www.mdpi.com/journal/sensors/stats)

Multiple requests from the same IP address are counted as one view.

[Is Standardization Necessary for Sharing of a Large Mid-Infrared Soil Spectral Library?\\
Previous](https://www.mdpi.com/1424-8220/20/23/6729) [Estimation of Peanut Leaf Area Index from Unmanned Aerial Vehicle Multispectral Images\\
Next](https://www.mdpi.com/1424-8220/20/23/6732)

[![X](https://mdpi-res.com/data/x-square-filled.svg)](https://x.com/Sensors_MDPI)[![Facebook](https://mdpi-res.com/data/facebook-square-filled.svg)](https://www.facebook.com/SensorsMDPI)[![LinkedIn](https://mdpi-res.com/data/linkedin-square-filled.svg)](https://www.linkedin.com/company/sensors-mdpi)

Sensors \- ISSN 1424-8220

[Imprint](https://www.mdpi.com/journal/sensors/imprint)

RSS Download RSS feed

[Download Flyer](https://mdpi-res.com/journals/3/flyer.pdf)

**Figure 1.**
Differences between traditional EEG devices and wearable EEG headbands.

![Sensors 20 06730 g001](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g001.png)

**Figure 2.**
A participant wearing the low-intrusive EEG headband.

![Sensors 20 06730 g002](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g002.png)

**Figure 3.**
Long short-term memory (LSTM) network diagram.

![Sensors 20 06730 g003](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g003.png)

**Figure 4.**
Deep learning pipeline: data acquisition, preprocessing, and deep learning architecture.

![Sensors 20 06730 g004](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g004.png)

**Figure 5.**
Muse electrodes position and brain functions.

![Sensors 20 06730 g005](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g005.png)

**Figure 6.**
Sample of raw EEG signal data through the four Muse channels.

![Sensors 20 06730 g006](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g006.png)

**Figure 7.**
Sample of a participant’s EEG signal for the five waves per channel. The left figure shows the brain waves for left-hand motor imagery and the right figure shows the brain waves for right hand motor imagery.

![Sensors 20 06730 g007](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g007.png)

**Figure 8.**
Construction of vector windowed input for a 20-session size applying 50% overlapping of sliding windows. ( **A**) Data from one participant with the 20 brain waves (5 waves per each of the 4 channels—AF7, AF8, TP9 and TP10) before segmentation in windows. ( **B**) Detailed vector values of a single window and the final vector, calculated as the arithmetic mean of the window vectors.

![Sensors 20 06730 g008](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g008.png)

**Figure 9.**
DL Architecture proposed based on 1-dimensional convolutional neural network (1D-CNN) and long short-term memory (LSTM) layers.

![Sensors 20 06730 g009](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g009.png)

**Figure 10.**
Examples of two noisy signals. ( **Left**) Recordings do not show any variation of the signals, possibly due to wrong contact with the skin. ( **Right**) Some signals with outliers in Delta TP9/TP10.

![Sensors 20 06730 g010](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g010.png)

**Figure 11.**
Test accuracy curves for different window sizes. ( **A**) Unstable accuracies for very little window sizes. ( **B**) Stable accuracies from 6.5 s session size. ( **C**) Some stable window sizes from 4 s session size. ( **D**) Best stable window sizes between 2 and 4 s of session size.

![Sensors 20 06730 g011](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g011.png)

**Figure 12.**
Recording example of experiment 2. M1 is the mark 1, labelled to know when the participant was imaging right/left side. Averaged channel values per wave type.

![Sensors 20 06730 g012](https://mdpi-res.com/sensors/sensors-20-06730/article_deploy/html/images/sensors-20-06730-g012.png)

**Table 1.**
Review of previous works about motor imagery using machine learning.

| Work | Method | Channels | Intrusive | Own Dataset | Subjects | Classes | Session Size | Validation Split | Accuracy |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| \[27\] | CNN+LSTM | EEG: 64 | Yes | No | Cross-Subject: 108 | Five | 120 s | 75–25% | 98.3% |
| \[28\] | LSTM | EEG: 64 | Yes | No | Intra-Subject: 109 | Five | 120 s | 5 × 5-fold | 97.8% |
| \[25\] | CNN+LSTM | Muse: 4 | Low | Yes | Intra-Subject: 1 | Four | 30 s | 90–10% | 80.13% |
| \[13\] | CNN+LSTM | Muse: 4 | Low | Yes | Cross-Subject: 4 | Binary | 20 s | 90–10% | 98.9% |
| \[26\] | SVM | Muse: 4 | Low | Yes | Intra-Subject: 8 | Binary | 10 s | 4-fold | 95.1% |
| \[32\] | SVM | EEG: 2 | Yes | No | Intra-Subject: 2 | Binary | 9 s | 50–50% | 82.14% |
| \[33\] | CNN | EEG: 28 | Yes | Yes | Intra-Subject: 2 | Binary | 5 s | 80–20% | 86.41% |
| \[36\] | RLDA<br>CNN | EEG: 22<br>EEG: 44 | Yes<br>Yes | No<br>Yes | Intra-Subject: 9<br>Intra-Subject: 20 | Four<br>Four | 4 s<br>4 s | ICV | 73.7%<br>93.9% |
| \[35\] | LSTM | EEG: 6 | Yes | No | Intra-Subject: 9 | Binary | 4 s | 5 × 5-fold | 79.6% |
| \[37\] | CNN | EEG: 3 | Yes | No | Intra-Subject: 9 | Binary | 4 s | 60%–40% | 78.44% |
| \[34\] | CNN+SAE | EEG: 3 | Yes | No | Intra-Subject: 9 | Binary | 4 s | 10 × 10-fold | 77.6% |
| \[39,40\] | LR | EEG: 128 | Yes | Yes | Intra-Subject: 29 | Three | 3 s | 50%–50% | 90.5% |
| \[38\] | CNN | EEG: 22 | Yes | No | Intra-Subject: 9<br>Cross-Subject: 9 | Four | 2 s | 4-fold | ~70%<br>~40% |

SVM: support vector machine; RLDA: regularized linear discriminant analysis; ICV: inner cross validation.

**Table 2.**
Validation of DL models for 2 s time-response.

| WS | TrAcc1 | VaAcc1 | TeAcc1 | TrAcc2 | VaAcc2 | TeAcc2 | TrAcc3 | VaAcc3 | TeAcc3 | TrAvg | VaAvg | TeAvg |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 2 s | 0.773846 | 0.760000 | 0.700000 | 0.795385 | 0.746667 | 0.705000 | 0.829231 | 0.786667 | 0.820000 | 0.799487 | 0.764444 | 0.741667 |
| 1.5 s | 0.747692 | 0.753333 | 0.720000 | 0.807692 | 0.806667 | 0.725000 | 0.847692 | 0.880000 | 0.850000 | 0.801025 | 0.813333 | 0.765000 |
| 1 s | 0.912308 | 0.840000 | 0.795000 | 0.829231 | 0.826667 | 0.740000 | 0.949231 | 0.920000 | 0.905000 | 0.896923 | 0.862222 | 0.813333 |
| 0.5 s | 0.920000 | 0.833333 | 0.805000 | 0.906154 | 0.860000 | 0.780000 | 0.940000 | 0.913334 | **0.930000** | 0.922051 | 0.868889 | **0.838333** |
| 0.25 s | 0.896923 | 0.873333 | 0.765000 | 0.832308 | 0.840000 | 0.745000 | 0.916923 | 0.873333 | 0.890000 | 0.882051 | 0.862222 | 0.800000 |
| 0.1 s | 0.841538 | 0.833333 | 0.760000 | 0.803077 | 0.773333 | 0.700000 | 0.840000 | 0.853333 | 0.855000 | 0.828205 | 0.820000 | 0.771667 |
| 0.05 s | 0.835384 | 0.866667 | 0.730000 | 0.692308 | 0.706667 | 0.720000 | 0.818462 | 0.853333 | 0.845000 | 0.782051 | 0.808889 | 0.765000 |

Averaged all accuracies from 5 iterations. Best test accuracies in bold letters. Best individual test-accuracy underlined. WS: window size; TrAccX: train accuracy of participant X; VaAccX: validation accuracy of participant X; TeAccX: test accuracy of participant X; TrAvg: train accuracy average; VaAvg: validation accuracy average; TeAvg: test accuracy average.

Feedback

[Posted by **5** X users](https://www.altmetric.com/details.php?domain=www.mdpi.com&citation_id=94911242&tab=twitter) Opens the X tab of this output's Altmetric details page

[Reddited by **1**](https://www.altmetric.com/details.php?domain=www.mdpi.com&citation_id=94911242&tab=reddit) Opens the Reddit tab of this output's Altmetric details page

[**42** readers on Mendeley](https://www.altmetric.com/details.php?domain=www.mdpi.com&citation_id=94911242#mendeley-demographics) Opens the Mendeley readers on this output's Altmetric details page

[See more details](https://www.altmetric.com/details.php?domain=www.mdpi.com&citation_id=94911242)
