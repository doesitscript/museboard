# Table S1 — detailed notes on 84 reviewed papers

Source: user-supplied `sensors-2225502-supplementary.pdf`, supplementary material
for Saibene et al., *Sensors* 2023, 23(5), 2798, DOI 10.3390/s23052798.
[Reference and provenance guide](README.md) · [Structured JSON](table-s1.json) ·
[CSV](table-s1.csv).

Original nine columns are flattened from grouped headers into named fields.
Cell text, line breaks and source wording are retained; `<br>` represents source
line breaks in the Markdown tables. Empty cells remain explicit; “NA”, “None” and
“Not available” retain their original meaning. Local `s1-NNN` identifiers follow
PDF row order and are not the main article's bibliography numbers. These are the
review authors' notes, not independent validations of the underlying papers.
Page previews preserve the original layout; the original PDF is on the public share.

## PDF page 1
![Original Table S1 layout, PDF page 1](media/table-s1-page-01.png)

### s1-001 — Abdalsalam (2018)
| Field | Source text |
| --- | --- |
| Reference | Abdalsalam, E., Yusoff, M. Z.,<br>Malik, A., Kamel, N. S., &<br>Mahmoud, D. (2018). Modulation<br>of sensorimotor rhythms for<br>brain-computer interface using<br>motor imagery with online<br>feedback. Signal, Image and<br>Video Processing, 12(3), 557-<br>564. |
| Application | Impact of Motor Imagery (MI) and<br>associated feedback on sensorimotor<br>rhythms assessment for Brain<br>Computer Interface (BCI) control. |
| EEG technology | Enobio 8: medically certified 8<br>dry/wet electrodes wearable<br>device with flexible positioning of<br>the electrodes, according to the<br>10/20 international system.<br>Employed electrodes: F3, F4, T7,<br>C3, Cz, C4, T8, and Pz.<br>Sampling rate: 500Hz. |
| Other technology | BCI2000 system for online<br>processing. |
| Preprocessing | Online: Laplacian filtering through<br>BCI2000. |
| Feature engineering | Online: alpha and beta power<br>estimation through bandpass<br>filtering for Event Related<br>Desynchronization/Synchronizatio<br>n (ERD/ERS) computation. |
| Classification / other analysis | Offline analysis (on calibration data):<br>visual inspection of EEG spectra and<br>coefficient of determination<br>computation.<br>Classification performed but strategy<br>not specified. |
| Feedback | Cursor movement on screen. |
| Dataset | Not available |

### s1-002 — Abdulwahab (2021)
| Field | Source text |
| --- | --- |
| Reference | Abdulwahab, S. S., Khleaf, H. K.,<br>& Jassim, M. H. (2021, August).<br>EEG Motor-Imagery BCI System<br>Based on Maximum Overlap<br>Discrete Wavelet Transform<br>(MODWT) and cubic SVM. In<br>Journal of Physics: Conference<br>Series (Vol. 1973, No. 1, p.<br>012056). IOP Publishing. |
| Application | Testing of different (Support Vector<br>Machine) SVM kernels after feature<br>extraction based on maximum overlap<br>wavelet transform. |
| EEG technology | Emotiv EPOC+: 10/20<br>international system, 14<br>electrodes (AF3, AF4, F7, F3, F4,<br>F8, FC5, FC6, T7, T8, P7, P8, O1,<br>O2) plus 2 reference electrodes. |
| Other technology | NA |
| Preprocessing | Chebyshev Type II lowpass filter<br>(40 Hz cutoff). |
| Feature engineering | Maximum overlap discrete<br>wavelet transform to extract<br>feature concerning all the EEG<br>rhythms. |
| Classification / other analysis | Different SVM kernel testing led to<br>better performances derived from the<br>application of cubic SVM. |
| Feedback | None |
| Dataset | Not available |

### s1-003 — Alanis-Espinosa (2020)
| Field | Source text |
| --- | --- |
| Reference | Alanis-Espinosa, M., & Gutiérrez,<br>D. (2020). On the assessment of<br>functional connectivity in an<br>immersive brain-computer<br>interface during motor imagery.<br>Frontiers in Psychology, 11,<br>1301. |
| Application | BCI system for the interaction with a<br>robot through different immersion<br>experiences. Users control the<br>movement of a NAO humanoid robot<br>as if the movement of the robot was<br>his/her own. |
| EEG technology | Electrode cap: 32-channel EEG<br>system (Mobita TMSi). |
| Other technology | Virtual reality headset. |
| Preprocessing | Bandpass filtered with a zero-<br>phase fourth-order Butterworth<br>(1 - 100 Hz) filter and notch<br>filtering (60 Hz) to remove artifact<br>caused by electrical power lines.<br>The blinking artifacts were<br>removed using Indepentent<br>Component Analysis (ICA). |
| Feature engineering | The coefficient of determination<br>(r2 value) provides a measure of<br>how strongly the means of two<br>distributions differ in relation to<br>variance. r2 is calculated for each<br>couple of electrodes considering<br>their PSD.<br>The channels and frequencies<br>with higher r2 values are selected<br>as features to train the classifier.<br>Partial directed coherence is used<br>to measure the coupling or<br>connectivity between different<br>channels in the frequency<br>domain. |
| Classification / other analysis | Actions: open/ close left or right hand,<br>left and right hands, move up and<br>down both feet.<br>Binary classifiers: each of the tested<br>classes compared against the resting<br>state.<br>Graph theory metrics to understand<br>the differences in functional brain<br>connectivity.<br>Linear Discriminant Analysis (LDA)<br>classifier is used to discriminate<br>between the control command<br>(detection of<br>features that characterize the MI<br>task) or the rest state. |
| Feedback | Feedback from the robot. |
| Dataset | Available upon request |

### s1-004 — Angrisani (2020)
| Field | Source text |
| --- | --- |
| Reference | Angrisani, L., Arpaia, P.,<br>Donnarumma, F., Esposito, A.,<br>Frosolone, M., Improta, G., ... &<br>Parvis, M. (2020, May).<br>Instrumentation for Motor<br>Imagery-based Brain Computer<br>Interfaces relying on dry<br>electrodes: a functional analysis.<br>In 2020 IEEE International<br>Instrumentation and<br>Measurement Technology<br>Conference (I2MTC) (pp. 1-6).<br>IEEE. |
| Application | Presentation of new instrumentation<br>and functional analysis of a wireless<br>wearable helmet with 8 dry electrodes. |
| EEG technology | Helmet (ab medica Helmate): 8<br>channels (Fp1, Fp2, Fz, Cz, C3,<br>C4, O1, O2 ) and 10 dry<br>electrodes. |
| Other technology | Helmet communicates via<br>Bluetooth with a PC. |
| Preprocessing | Bandpass (1 - 45 Hz)<br>and notch (50 Hz) filtered. |
| Feature engineering | Common Spatial Pattern (CSP). |
| Classification / other analysis | Five exercises have been executed:<br>squeeze a soft ball,<br>dorsiflexion of the ankle, flex-<br>extension of the forearm, finger<br>mobilization by clenching a<br>clothespin, and flex-extension of<br>the leg. Therefore, five binary<br>classifications comparing each<br>exercise with respect to left and right<br>imagined movement are performed.<br>Classification performed by using<br>Random Forest (RF) and SVM with<br>Gaussian kernel. |
| Feedback | None |
| Dataset | Not available |

### s1-005 — Apicella (2021)
| Field | Source text |
| --- | --- |
| Reference | Apicella, A., Arpaia, P.,<br>Frosolone, M., & Moccaldi, N.<br>(2021). High-wearable EEG-<br>based distraction detection in<br>motor rehabilitation. Scientific<br>Reports, 11(1), 1-9. |
| Application | EEG-based distraction detection:<br>during a rehabilitation motor task,<br>EEG trend is influenced by the state of<br>the patient attention or distraction to<br>the task itself. |
| EEG technology | AB-Medica Helmate 8, dry<br>electrodes, 8 channels. |
| Other technology | Use dedicated software (Helm8<br>Software Manager). |
| Preprocessing | Acquisition software allows to use<br>several filters (e.g., notch and<br>IIR). Artifact removal (ICA). |
| Feature engineering | Relative and absolute PSD.<br>Features (frequency domain): 7<br>traditional EEG bands, nine 8 Hz<br>bands, 12 4 Hz bands.<br>Features (time domain): CSP<br>preceded or not by different types<br>of Filter-Banks. |
| Classification / other analysis | Classifiers: kNN (k-Nearest<br>Neighbor), SVM, ANN (Artificial<br>Neural Network), LDA, NB (Naive<br>Bayes).<br>Best accuracy achieved with k-NN<br>(92.8 ± 1.6%). |
| Feedback | None |
| Dataset | Available upon request |

### s1-006 — Arfaras (2017)
| Field | Source text |
| --- | --- |
| Reference | Arfaras, G., Athanasiou, A.,<br>Pandria, N., Kavazidi, K. R.,<br>Kartsidis, P., Astaras, A., &<br>Bamidis, P. D. (2017, June).<br>Visual versus kinesthetic motor<br>imagery for BCI control of robotic<br>arms (Mercury 2.0). In 2017<br>IEEE 30th International<br>Symposium on Computer-Based<br>Medical Systems (CBMS) (pp.<br>440-445). IEEE. |
| Application | Control of house developed robotic<br>arms (8 degrees of freedom).<br>Compare two different modalities of<br>MI: visual observation (VMI) and<br>kinesthetic<br>rehearsal (KMI) of movements. |
| EEG technology | Emotiv Epoc. |
| Other technology | Emotiv Cognitiv suite to train the<br>BCI (for each subject). |
| Preprocessing | Not specified (through Emotiv<br>Cognitiv Suite). |
| Feature engineering | Not specified (through Emotiv<br>Cognitiv Suite). |
| Classification / other analysis | Not specified (through Emotiv<br>Cognitiv Suite). |
| Feedback | None |
| Dataset | Not available |

## PDF page 2
![Original Table S1 layout, PDF page 2](media/table-s1-page-02.png)

### s1-007 — Athanasiou (2017)
| Field | Source text |
| --- | --- |
| Reference | Athanasiou, A., Arfaras, G.,<br>Xygonakis, I., Kartsidis, P.,<br>Pandria, N., Kavazidi, K. R., ... &<br>Bamidis, P. D. (2017, June).<br>Commercial BCI Control and<br>functional brain networks in<br>spinal cord injury: a proof-of-<br>concept. In 2017 IEEE 30th<br>International Symposium on<br>Computer-Based Medical<br>Systems (CBMS) (pp. 262-267).<br>IEEE. |
| Application | Control of a robotic arm for movement<br>restoration and rehabilitation of spinal<br>cord Injury patients. |
| EEG technology | Use of both wired and wireless<br>EEG:<br>- Nihon-Kohden (Japan) 128-<br>channel EEG with a Brain<br>Products active electrodes cap<br>using the 10/5 international<br>electrode system.<br>- Emotiv Epoc + with 14 channels. |
| Other technology | NA |
| Preprocessing | Signal pre-processing through<br>MATLAB:<br>- band-pass (Finite Impulse-<br>Response) FIR filter (0.5 - 30 Hz)<br>- EEGLAB toolbox to perform<br>INFOMAX ICA. |
| Feature engineering | Not specified. |
| Classification / other analysis | Classification of rest, left/right hand<br>conditions and functional connectivity<br>analyses. |
| Feedback | Robotic arm movement. |
| Dataset | Not available |

### s1-008 — Barria (2021)
| Field | Source text |
| --- | --- |
| Reference | Barria, P., Pino, A., Tovar, N.,<br>Gomez-Vargas, D., Baleta, K.,<br>Díaz, C. A., ... & Cifuentes, C. A.<br>(2021). BCI-Based Control for<br>Ankle Exoskeleton T-FLEX:<br>Comparison of Visual and Haptic<br>Stimuli with Stroke Survivors.<br>Sensors, 21(19), 6431. |
| Application | Control of ankle exoskeleton through<br>brain computer interfacing. |
| EEG technology | Enobio 20, 500 Hz frequency rate,<br>and high dynamic resolution (24<br>bits, 0.05 uV).<br>Employed electrodes: C1, C2,<br>FCz, and CPz. Cz used as the<br>reference electrode.<br>NIC 2.0 Software for motor cortex<br>recording.<br>OpenVibe to process EEG data in<br>real-time. |
| Other technology | T-FLEX ankle exoskeleton.<br>A stimulation was given to help<br>performing the motor imagery<br>task. |
| Preprocessing | Laplacian spatial filter and a 4th-<br>order Butterworth bandpass filter<br>(pass band ripple of 0.5 dB) with<br>cutoff between 16 and 24 Hz. |
| Feature engineering | Consider threshold on beta power<br>rebound.<br>PSD to estimate the variation of<br>energy present in the Event<br>Related Potential (ERP). |
| Classification / other analysis | Analysis on the success rate in using<br>the BCI, based on the beta power<br>rebound threshold.<br>Quebec User Evaluation of<br>Satisfaction with Assistive<br>Technology test to evaluate patients'<br>satisfaction. |
| Feedback | T-FLEX movement. |
| Dataset | See: https://www.clinicaltrials.<br>gov/ct2/show/NCT04995367 |

### s1-009 — Bista (2018)
| Field | Source text |
| --- | --- |
| Reference | Bista, S., & BikramAdhikari, N.<br>(2018, October). Performance<br>Analysis of Tri-channel Active<br>Electrode EEG Device Designed<br>for Classification of Motor<br>Imagery Brainwaves for Brain<br>ComputerInterface. In 2018<br>International Conference on<br>Advances in Computing,<br>Communication Control and<br>Networking (ICACCCN) (pp.<br>662-667). IEEE. |
| Application | Design a simple, low cost, 3-channel<br>active electrode EEG data acquisition<br>device. |
| EEG technology | Self-made EEG device: C3, Cz,<br>and C4 electrodes. |
| Other technology | The data acquisition tool consists<br>of an Arduino-Uno hardware and<br>MATLAB Software communicating<br>via USB connection. |
| Preprocessing | Notch filter (50Hz) followed by<br>ICA to remove ocular and<br>muscular artifacts. |
| Feature engineering | Wavelet decomposition. |
| Classification / other analysis | LDA for binary classification: right/left<br>hand. |
| Feedback | None |
| Dataset | Not available |

### s1-010 — Cardoso (2021)
| Field | Source text |
| --- | --- |
| Reference | Cardoso, V. F., Delisle-<br>Rodriguez, D., Romero-Laiseca,<br>M. A., Loterio, F. A., Gurve, D.,<br>Floriano, A., ... & Freire Bastos-<br>Filho, T. (2021). Effect of a<br>Brain–Computer Interface Based<br>on Pedaling Motor Imagery on<br>Cortical Excitability and<br>Connectivity. Sensors, 21(6),<br>2020. |
| Application | Cycling based BCI. |
| EEG technology | Open BCI Cyton board, 8 EEG<br>channels (FC1, FC2, C3, C4, Cz,<br>CP1, CP2, and Pz), 250 Hz<br>sampling rate. |
| Other technology | BCI also composed of a notebook,<br>a Raspberry Pi board, and a<br>motorized pedal. |
| Preprocessing | Notch filter (60 Hz). |
| Feature engineering | Analysis of ERD patterns into the<br>time–frequency representation,<br>relative power into the frequency<br>domain, and EEG connectivity. |
| Classification / other analysis | Not specified. |
| Feedback | Passive pedaling feedback. |
| Dataset | Not available |

### s1-011 — Carrino (2012)
| Field | Source text |
| --- | --- |
| Reference | Carrino, F., Dumoulin, J.,<br>Mugellini, E., Abou Khaled, O., &<br>Ingold, R. (2012, January). A<br>self-paced BCI system to control<br>an electric wheelchair:<br>Evaluation of a commercial, low-<br>cost EEG device. In 2012<br>ISSNIP biosignals and<br>biorobotics conference:<br>biosignals and robotics for better<br>and safer living (BRC) (pp. 1-6).<br>IEEE. |
| Application | GERBIL (self-paced BCI) application<br>for wearable EEG signal processing.<br>Based on OpenViBE. |
| EEG technology | Emotiv Epoc chosen after<br>considering other two devices<br>OCZ NIA and Neurosky MindSet.<br>Experiment: MindMedia NeXuS<br>32b. Channels: C3;C4;FC3;FC4;<br>C5;C1;C2;C6;CP3;CP4. |
| Other technology | Bluetooth for communication.<br>Virtual Reality Peripheral Network<br>(based on TCP/IP protocol) to<br>guarantee the communication with<br>the GERBIL application. |
| Preprocessing | Laplacian surface filtering<br>(through OpenViBE). Provide two<br>signals corresponding to the<br>sensorimotor cortex related to<br>left/right hand movement.<br>Temporal filter to extract the<br>bandwidth (8 - 24 Hz).<br>Temporal epoching. |
| Feature engineering | Feature extracted through<br>OpenViBE. |
| Classification / other analysis | LDA (k-fold cross validation) for<br>classification of left/right hand<br>movement.<br>GERBIL provides the command to<br>the wheelchair by checking the<br>classification ouput continuously. |
| Feedback | Command a smart wheelchair. |
| Dataset | Not available |

### s1-012 — Cha (2019)
| Field | Source text |
| --- | --- |
| Reference | Cha, K., Lee, J., Kim, H., Kim,<br>C., & Lee, S. (2019, February).<br>Steady-State Somatosensory<br>Evoked Potential based Brain-<br>Computer Interface for Sit-to-<br>Stand Movement Intention. In<br>2019 7th International Winter<br>Conference on Brain-Computer<br>Interface (BCI) (pp. 1-3). IEEE. |
| Application | Simultaneous hybrid BCI by<br>combining MI with vibrotactile<br>stimulation. |
| EEG technology | g.Nautilus: 32-channel wireless<br>EEG system. |
| Other technology | Custom made vibrotactile motors. |
| Preprocessing | Band-pass filtered (0.5 - 100 Hz).<br>Notch filtered (60 Hz). |
| Feature engineering | Feature extraction with Filter Bank<br>CSP and feature selection with<br>MIBIF. |
| Classification / other analysis | SVM to detect sit to stand movement<br>intention. |
| Feedback | None |
| Dataset | Not available |

## PDF page 3
![Original Table S1 layout, PDF page 3](media/table-s1-page-03.png)

### s1-013 — Daeglau (2020)
| Field | Source text |
| --- | --- |
| Reference | Daeglau, M., Wallhoff, F.,<br>Debener, S., Condro, I. S.,<br>Kranczioch, C., & Zich, C.<br>(2020). Challenge accepted?<br>Individual performance gains for<br>motor imagery practice with<br>humanoid robotic EEG<br>neurofeedback. Sensors, 20(6),<br>1620. |
| Application | Neurofeedback through foot MI<br>practice (preceded by real<br>movements) with humanoid robot.<br>The paradigm consisted in a race<br>between a brain commanded robot<br>and a computer commanded one,<br>after a training phase divided in 2<br>blocks, to investigate social effects on<br>neurofeedback. |
| EEG technology | SMARTING: 24 electrodes, with<br>FCz as ground and Afz as<br>reference electrodes.<br>Sampling rate: 500 Hz. |
| Other technology | NAO humanoid robot.<br>Data acquisition through<br>OpenVibe. |
| Preprocessing | Online analysis<br>- High pass (8 Hz) and low pass<br>(30 Hz) FIR filtering (EEGLAB).<br>- Signal epoching.<br>Offline analysis:<br>- High pass (1 Hz) and low pass<br>(40 Hz) FIR filtering (EEGLAB).<br>- Signal epoching plus epoch<br>rejection when presenting<br>artifacts. Use of ICA to discard<br>specific epochs.<br>- After artifact rejection, the signal<br>was low pass (30 Hz) and high<br>pass (8 Hz) FIR filtered.<br>Improbable channels were<br>identified through an EEGLAB<br>extension function. Signal were<br>further segmented and outliers<br>removed. |
| Feature engineering | Online feature: ERD.<br>Offline features: NA.<br>Online analysis: Selection of a<br>single channel with a stronger<br>relative ERD depending on the<br>data of 2 executed experiment<br>blocks.<br>Offline analysis: choose a region<br>of interest comprising channels<br>Cz, CP1, CPz, and CP2. |
| Classification / other analysis | Online analysis: LDA classification<br>plus relative ERD.<br>Offline analysis: statistical analysis. |
| Feedback | Robot movement. |
| Dataset | Not available |

### s1-014 — Dehzangi (2013)
| Field | Source text |
| --- | --- |
| Reference | Dehzangi, O., Zou, Y., & Jafari,<br>R. (2013, November).<br>Simultaneous classification of<br>motor imagery and SSVEP EEG<br>signals. In 2013 6th International<br>IEEE/EMBS Conference on<br>Neural Engineering (NER) (pp.<br>1303-1306). IEEE. |
| Application | Simultaneous classification of MI and<br>steady-state visual evoked<br>potentials (SSVEP) tasks. |
| EEG technology | Data acquisition system, designed<br>and developed by the authors: set<br>of active dry-contact electrodes, 8<br>channels (C3, C4, FC3, FC4, P07,<br>P08, Oz, and POz). |
| Other technology | The system also consists of alow-<br>noise recording electronics<br>including Texas Instruments<br>ADS1299 and<br>Bluetooth low energy<br>communication module. |
| Preprocessing | Filtered (0.5 - 30 Hz). |
| Feature engineering | C3, C4, FC3, FC4 electrodes<br>used for MI and the rest for<br>SSVEP task.<br>Extracted features: band power,<br>fractal dimension and wavelet<br>packet tree. |
| Classification / other analysis | SVM classifier to distinguish the<br>imaginary right and left hand<br>movements. |
| Feedback | None |
| Dataset | Not available |

### s1-015 — Djamal (2017)
| Field | Source text |
| --- | --- |
| Reference | Djamal, E. C., Abdullah, M. Y., &<br>Renaldi, F. (2017). Brain<br>computer interface game<br>controlling using fast fourier<br>transform and learning vector<br>quantization. Journal of<br>Telecommunication, Electronic<br>and Computer Engineering<br>(JTEC), 9(2-5), 71-74. |
| Application | BCI for game controlling. |
| EEG technology | Neurosky with Fp1 channel. |
| Other technology | NA |
| Preprocessing | Use Fast Fourier Transform (FFT)<br>to move in the frequency domain. |
| Feature engineering | Not specified. |
| Classification / other analysis | Learning vector quantization to<br>predict upward or downward<br>movement for character control. |
| Feedback | Movement of the game character. |
| Dataset | Not available |

### s1-016 — Du Bois (2021)
| Field | Source text |
| --- | --- |
| Reference | Du Bois, N., Bigirimana, A. D.,<br>Korik, A., Kéthina, L. G.,<br>Rutembesa, E., Mutabaruka, J.,<br>... & Coyle, D. H. (2021).<br>Neurofeedback with low-cost,<br>wearable<br>electroencephalography (EEG)<br>reduces symptoms in chronic<br>Post-Traumatic Stress Disorder.<br>Journal of affective disorders,<br>295, 1319-1334. |
| Application | Effect of NeuroFeedback training on<br>patients with syntoms of post-<br>traumatic stress disorder. |
| EEG technology | High resolution EEG for one<br>participant: Nautilus Pro and<br>Nautilus Ladybird, 32 channels.<br>FlexEEG 8-channel passive<br>electrode EEG headset<br>(NeuroCONCISE, 2021) for rest of<br>participants. |
| Other technology | Use NeuroroSensi games<br>platform. |
| Preprocessing | Frequency bands filtering: 8-12Hz<br>(alpha), 12-18Hz (low beta), 18-<br>28Hz (high beta), and 28-40Hz<br>(low gamma).<br>High-pass and low-pass FIR filter<br>modules (band-pass attenuation<br>0dB, band-stop attenuation 60<br>dB). |
| Feature engineering | CSP and mutual information. |
| Classification / other analysis | LDA classifier for binary classification<br>of left or right hand MI. |
| Feedback | Feedback was presented visually<br>via a videogame. |
| Dataset | Not available |

### s1-017 — Freer (2020)
| Field | Source text |
| --- | --- |
| Reference | Freer, D., & Yang, G. Z. (2020).<br>MIndGrasp: A New Training and<br>Testing Framework for Motor<br>Imagery Based 3-Dimensional<br>Assistive Robotic Control. arXiv<br>preprint arXiv:2003.00369. |
| Application | Assistive robotic control. Train a BCI<br>in a simulated environment that<br>resembles real-world assistive<br>scenarios. |
| EEG technology | g.Nautilus: 32-channel. |
| Other technology | Robotic arm |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Classifier: Riemannian MDM.<br>4 classes: left, right, both hands, both<br>feet. |
| Feedback | Grasping objects. |
| Dataset | SIMULATED EEG |

### s1-018 — Freer (2019)
| Field | Source text |
| --- | --- |
| Reference | Freer, D., Deligianni, F., & Yang,<br>G. Z. (2019, May). Adaptive<br>Riemannian BCI for enhanced<br>motor imagery training protocols.<br>In 2019 IEEE 16th International<br>Conference on Wearable and<br>Implantable Body Sensor<br>Networks (BSN) (pp. 1-4). IEEE. |
| Application | Improve real-time feedback through<br>adaptive Riemannian BCI. |
| EEG technology | g.Nautilus: 32-channel wet. |
| Other technology | NA |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Adaptive Riemannian classifier to<br>detect 4 different MI conditions<br>(left/right hand, both hands/feet). |
| Feedback | None |
| Dataset | BCI competition IV dataset 2a<br>and own dataset (not available). |

### s1-019 — Gant (2018)
| Field | Source text |
| --- | --- |
| Reference | Gant, K., Guerra, S.,<br>Zimmerman, L., Parks, B. A.,<br>Prins, N. W., & Prasad, A.<br>(2018). EEG-controlled<br>functional electrical stimulation<br>for hand opening and closing in<br>chronic complete cervical spinal<br>cord injury. Biomedical physics &<br>engineering express, 4(6),<br>065005. |
| Application | BCI-FES system for spinal cord injury<br>patients restoration. The authors<br>propose an open and closed loop BCI-<br>FES configuration. |
| EEG technology | 20-channel (used Cz, C1, C2, C3,<br>C4) wireless EEG system (B-Alert<br>X24, Advanced Brain Monitoring,<br>Carlsbad, CA). Reference<br>electrodes placed on mastoids. |
| Other technology | Bluetooth for communication.<br>Functional Electrical Stimulation<br>(FES) devices. |
| Preprocessing | 4th order bandpass filter (5 - 35<br>Hz). |
| Feature engineering | Not specified |
| Classification / other analysis | Online decoding with SVM classifier.<br>Wilcoxon rank sum test to determine<br>whether there were significant<br>differences in accuracies between<br>spinal cord injured subjects and<br>control ones. |
| Feedback | FES and hand opening/closing if<br>intention correctly classified. |
| Dataset | Not available |

## PDF page 4
![Original Table S1 layout, PDF page 4](media/table-s1-page-04.png)

### s1-020 — Garcia-Moreno (2020)
| Field | Source text |
| --- | --- |
| Reference | Garcia-Moreno, F. M.,<br>Bermudez-Edo, M., Garrido, J.<br>L., & Rodríguez-Fórtiz, M. J.<br>(2020). Reducing response time<br>in motor imagery using a<br>headband and deep learning.<br>Sensors, 20(23), 6730. |
| Application | Investigate the smallest response time<br>that obtains a competitive accuracy on<br>the detection of MI using deep<br>learning. |
| EEG technology | Muse headband version 2 by<br>InteraXon considering 4 channels:<br>AF7, AF8 TP9, TP10. |
| Other technology | Mind Monitor application to record<br>the brain signals in real-time. |
| Preprocessing | Notch filter (50Hz) and noise<br>removal using Exploratory Data<br>Analysis (EDA). |
| Feature engineering | Concatenation of alpha, beta,<br>gamma, theta and delta waves +<br>deep features extracted from 1D-<br>CNN (Convolutional Neural<br>Network) layer. |
| Classification / other analysis | Deep learning architecture based on<br>1D-CNN and Long Short Term<br>Memory (LSTM) layers. Classification<br>left/right hand. |
| Feedback | None |
| Dataset | Not available |

### s1-021 — Garcia-Moreno (2020)
| Field | Source text |
| --- | --- |
| Reference | Garcia-Moreno, F. M.,<br>Bermudez-Edo, M., Rodríguez-<br>Fórtiz, M. J., & Garrido, J. L.<br>(2020, July). A CNN-LSTM deep<br>Learning classifier for motor<br>imagery EEG detection using a<br>low-invasive and low-Cost BCI<br>headband. In 2020 16th<br>International Conference on<br>Intelligent Environments (IE) (pp.<br>84-91). IEEE. |
| Application | Detect EEG-MI (left and right hand) as<br>a first assessment prior to assessment<br>of user's (especially elderly's)<br>independence in using low-cost and<br>non-invasive devices. |
| EEG technology | Muse headband 2: 10/20<br>international system, 4 goldplated<br>cup bipolar electrodes (TP9, AF7,<br>AF8, TP10). The Fpz electrode is<br>used only as a reference.<br>Mind Monitor mobile application<br>for real-time signal recording.<br>Sampling rate: 250Hz. |
| Other technology | Bluetooth pairing between Muse<br>headband and mobile phone. |
| Preprocessing | Mind Monitor direct rhythm (delta,<br>theta, alpha, beta, gamma)<br>extraction through Power Spectral<br>Density (PSD).<br>Different window sizes tested with<br>50% overlap. |
| Feature engineering | Using directly a CNN layer in the<br>proposed DL model for feature<br>extraction. |
| Classification / other analysis | 3 users for model evaluation (90% of<br>each user data for training and 10%<br>for validation) and 1 for testing.<br>DL model (Python and Keras library):<br>- 1 Input layer 3D (sample, timesteps,<br>features).<br>- 1 CNN layer (32 filters of size 1) to<br>extract relevant features from the<br>brain waves corresponding to the 5<br>rhythms.<br>- 1 LSTM layer (32 neurons, 0.2<br>dropout, 0.001 regularizer) to classify<br>the time series.<br>Perform parameter tuning and model<br>evaluation with accuracy and MSE. |
| Feedback | None |
| Dataset | Not available |

### s1-022 — Gaxiola-Tirado (2019)
| Field | Source text |
| --- | --- |
| Reference | Gaxiola-Tirado, J. A., Iáñez, E.,<br>Ortíz, M., Gutiérrez, D., & Azorín,<br>J. M. (2019, July). Effects of an<br>exoskeleton-assisted gait motor<br>imagery training in functional<br>brain connectivity. In 2019 41st<br>Annual International Conference<br>of the IEEE Engineering in<br>Medicine and Biology Society<br>(EMBC) (pp. 429-432). IEEE. |
| Application | Robotic exoskeleton for gait<br>rehabilitation. |
| EEG technology | StarStim R32 system<br>(Neuroelectrics). EEG signals<br>from 30 channels placed on the<br>scalp<br>according to the extended 10/20<br>system (P7, P4, CZ, PZ, P3,<br>P8, O1, O2, C2, C4, F4, FP2, FZ,<br>C3, F3, FP1, C1, OZ, PO4,<br>FC6, FC2, AF4, CP6, CP2, CP1,<br>CP5, FC1, FC5, AF3, PO3)<br>at a sampling frequency of 500<br>Hz. |
| Other technology | Communication between<br>exoskeleton and the computer<br>through a bluetooth port using<br>MATLAB. |
| Preprocessing | Band-pass filter (0.5 - 50 Hz),<br>notch filter (50 Hz) and Laplacian<br>filter.<br>ICA analysis with EEGLAB<br>toolbox to detect visually the<br>presence of blinking artifacts. |
| Feature engineering | Partial directed coherence<br>analysis. |
| Classification / other analysis | Analysis of the change of functional<br>connectivity. |
| Feedback | Exoskeleton movement. |
| Dataset | Not available |

### s1-023 — Guan (2021)
| Field | Source text |
| --- | --- |
| Reference | Guan, S., Li, J., Wang, F., Yuan,<br>Z., Kang, X., & Lu, B. (2021).<br>Discriminating three motor<br>imagery states of the same joint<br>for brain-computer interface.<br>PeerJ, 9, e12027. |
| Application | Proposal of a new BCI framework<br>including feature extraction and<br>classification for motor imagery. |
| EEG technology | Emotiv Epoc + with 14 channels<br>(AF3, F7, F3, FC5, T7, P7, O1,<br>O2, P8, T8, FC6, F4, F8, and<br>AF4) and 2 reference electrodes<br>(CMS, DRL). |
| Other technology | NA |
| Preprocessing | 5th order Butterworth filter (8 - 30<br>Hz); automatic artifact removal<br>toolbox to remove ocular and<br>muscular artifacts; Common<br>Average Reference (CAR) to<br>reduce background noise;<br>endpoint effect deletion through<br>mirror extending technology. |
| Feature engineering | Based on local mean<br>decomposition (LMD), cloud<br>model, and CSP, a feature<br>extraction method called LMD-<br>CSP is proposed to extract<br>distinguishable features. |
| Classification / other analysis | Multi-objective grey wolf optimization<br>twin support vector machine to<br>classify shoulder abduction,<br>extension, and flexion MI. |
| Feedback | None |
| Dataset | Not available |

### s1-024 — Guan (2019)
| Field | Source text |
| --- | --- |
| Reference | Guan, S., Zhao, K., & Yang, S.<br>(2019). Motor imagery EEG<br>classification based on decision<br>tree framework and Riemannian<br>geometry. Computational<br>intelligence and neuroscience,<br>2019. |
| Application | Methodological for multi-class MI<br>problem classification (shoulder<br>flexion, extension,<br>and abduction). |
| EEG technology | Emotiv EPOC+: 10/20<br>international system, 14<br>electrodes (AF3, AF4, F7, F3, F4,<br>F8, FC5, FC6, T7, T8, P7, P8, O1,<br>O2) plus 2 reference electrodes.<br>Sampling rate: 128Hz. |
| Other technology | NA |
| Preprocessing | Not specified |
| Feature engineering | Feature extraction obtained by<br>combination of semisupervised<br>joint mutual information with<br>general discriminate analysis<br>(SJGDA) to reduce the dimension<br>of vectors in the Riemannian<br>tangent plane. |
| Classification / other analysis | 1. Subject-specific decision tree<br>framework with filter geodesic<br>minimum distance to Riemannian<br>mean for multi-class problem.<br>2. SJGDA and subject-specific<br>decision tree kNN for multi-class<br>problem after tangent space<br>mapping.<br>Tested on 3 dataset: BCI Competition<br>IV dataset 2a, BCI Competition III<br>dataset IIIa, own dataset. |
| Feedback | None |
| Dataset | The BCI Competition datasets are<br>available online, while the<br>authors' dataset is available upon<br>request. |

### s1-025 — Hirsch (2020)
| Field | Source text |
| --- | --- |
| Reference | Hirsch, G., Dirodi, M., Xu, R.,<br>Reitner, P., & Guger, C. (2020,<br>July). Online classification of<br>motor imagery using EEG and<br>fNIRS: a hybrid approach with<br>real time human-computer<br>interaction. In International<br>Conference on Human-<br>Computer Interaction (pp. 231-<br>238). Springer, Cham. |
| Application | Real- time hybrid BCI for MI,<br>combining EEG and fNIRS. |
| EEG technology | Wireless g.Nautilus fNIRS (g.tec)<br>with 16 channels of EEG,<br>combined with 8 channels of<br>fNIRS. |
| Other technology | NA |
| Preprocessing | Band pass filtered with a 6th-<br>order Butterworth filter (8 - 30 Hz)<br>to limit the bandwidth to the<br>alpha/mu and beta band. 2nd-<br>order notch filter (50 Hz) to<br>remove power line interference. |
| Feature engineering | CSP |
| Classification / other analysis | LDA detect right/left grasp. |
| Feedback | Direct positive feedback is<br>provided for the subjects to<br>facilitate the imagination of the<br>movements. |
| Dataset | Not available |

## PDF page 5
![Original Table S1 layout, PDF page 5](media/table-s1-page-05.png)

### s1-026 — Jameel (2019)
| Field | Source text |
| --- | --- |
| Reference | Jameel, H. F., Mohammed, S. L.,<br>& Gharghan, S. K. (2019,<br>October).<br>Electroencephalograph-based<br>wheelchair controlling system for<br>the people with motor disability<br>using advanced brainwear. In<br>2019 12th International<br>Conference on Developments in<br>eSystems Engineering (DeSE)<br>(pp. 843-848). IEEE. |
| Application | EEG wheelchair control system for<br>disabled people. |
| EEG technology | Emotiv Insight (using electrodes<br>AF3, AF4, T7, T8, Pz). |
| Other technology | DC motor driver, microcontroller,<br>DC motor, microwave sensor,<br>arduino for electric wheelchair. |
| Preprocessing | not clearly specified |
| Feature engineering | not clearly specified |
| Classification / other analysis | not clearly specified |
| Feedback | Wheelchair movement. |
| Dataset | Not available |

### s1-027 — Jawanjalkar (2017)
| Field | Source text |
| --- | --- |
| Reference | Jawanjalkar, A. R., & Padole, D.<br>V. (2017, March). Development<br>of soft computing technique for<br>classification of EEG signal. In<br>2017 International Conference<br>on Innovations in Information,<br>Embedded and Communication<br>Systems (ICIIECS) (pp. 1-6).<br>IEEE. |
| Application | Soft computing techniques for EEG<br>data classification. |
| EEG technology | The acquisition device consists of<br>a pre-amplifier unit, a<br>microcontroller unit,<br>and a Bluetooth transmit unit.<br>The EEG device uses dry<br>electrodes. |
| Other technology | NA |
| Preprocessing | Noise removal (not specified). |
| Feature engineering | Sub-band CSP. |
| Classification / other analysis | LDA and fuzzy integral with Particle<br>Swarm Optimization (PSO). |
| Feedback | None |
| Dataset | The authors report the following<br>link, which is not available:http:<br>//www.bsp.brain.riken.<br>jp/~qibin/homepage/Datasets.html |

### s1-028 — Jiang (2017)
| Field | Source text |
| --- | --- |
| Reference | Jiang, Y., Hau, N. T., & Chung,<br>W. Y. (2017). Semiasynchronous<br>BCI using wearable two-channel<br>EEG. IEEE Transactions on<br>Cognitive and Developmental<br>Systems, 10(3), 681-686. |
| Application | Propose a semiasynchronous MI-<br>based BCI applying discrete and<br>continuous feedback. |
| EEG technology | Proposed wearable wireless EEG<br>system: headset (2 channels C3<br>and C4) + PC based<br>signal processing module. EEG<br>headset is comprised of a sensory<br>detection module and a sensory<br>processing module. |
| Other technology | The digitized data is wirelessly<br>transmitted to the PC via a<br>Bluetooth low-energy<br>module. |
| Preprocessing | Not specified |
| Feature engineering | To extract features, the ERD/ERS<br>in alpha band (8 - 12 Hz) was<br>measured. |
| Classification / other analysis | SVM to detect left/right hand MI. |
| Feedback | Discrete feedback for training and<br>continuous feedback for testing. |
| Dataset | Not available |

### s1-029 — Karakullukcu (2022)
| Field | Source text |
| --- | --- |
| Reference | Karakullukcu, N., & Yilmaz, B.<br>(2022). Detection of Movement<br>Intention in EEG-Based Brain-<br>Computer Interfaces Using<br>Fourier-Based<br>Synchrosqueezing Transform.<br>International Journal of Neural<br>Systems, 32(01), 2150059. |
| Application | Identify and characterize movement<br>intention (resting and MI) using<br>multichannel EEG signals and Fourier-<br>based synchrosqueezing transform, to<br>assist people affected by motor<br>impairments. |
| EEG technology | Active dry g.Sahara cap (Cz, FP2,<br>F3, Fz, F4, T7, C3, FP1, C4, T8,<br>P3, Pz, P4, PO7, PO8 and Oz)<br>and g.Nautilus amplifier.<br>Reference electrodes were placed<br>behind the ear lobes.<br>Sampling rate: 500 Hz. |
| Other technology | NA |
| Preprocessing | In hardware bandpass (2 - 30 Hz)<br>and notch (50 Hz) filtering.<br>The authors perform manual pre-<br>processing of the signal through<br>MATLAB.<br>FP1 and FP2 channels removed<br>due to highly corrupted signal by<br>muscle movement.<br>The authors selected manually<br>the trials with less noise. |
| Feature engineering | In order to determine the best<br>features, 12 methods were used:<br>statistical features (e.g.,<br>skewness, log energy entropy,<br>Shannon entropy, kurtosis and<br>energy), time-domain methods<br>(autoregressive modeling),<br>frequency-domain approaches<br>(PSD using the Welch method<br>with a Hamming window (50%<br>overlap), mu (8–12.5 Hz) and beta<br>(13–30 Hz) powers, and their ratio<br>(mu power/beta power)), time-<br>frequency domain feature<br>(discrete wavelet transform with<br>Daubechies 4 wavelet function<br>and the Fourier-based<br>synchrosqueezing transform). |
| Classification / other analysis | The classification methods<br>investigated were the k-nearest<br>neighbors, LDA, fine tree, Naive<br>Bayes (Gaussian kernel) and SVM<br>(Gaussian/quadratic kernel).<br>SPSS was used to analyze the data<br>and the results statistically. |
| Feedback | None |
| Dataset | Not available |

### s1-030 — Ketola (2022)
| Field | Source text |
| --- | --- |
| Reference | Ketola, E., Lloyd, C., Shuhart, D.,<br>Schmidt, J., Morenz, R.,<br>Khondker, A., & Imtiaz, M. (2022,<br>January). Lessons Learned from<br>the Initial Development of a Brain<br>Controlled Assistive Device. In<br>2022 IEEE 12th Annual<br>Computing and Communication<br>Workshop and Conference<br>(CCWC) (pp. 0580-0585). IEEE. |
| Application | MI to control a mounted robotic arm<br>with the aim of enable disabled people<br>to perform basic lifting and moving<br>tasks. |
| EEG technology | Emotiv EPOC X headset<br>(reference electrodes on P3 and<br>P4). |
| Other technology | Six-axis DOFBOT robotic arm<br>(commercially available for<br>replicability), BLE 5.0 adapter, and<br>a Raspberry Pi development<br>board.<br>A modular design was preferred to<br>allow further development. |
| Preprocessing | In-built bandpass (0.2 - 45 Hz)<br>and notch filtering. |
| Feature engineering | Not specified |
| Classification / other analysis | Not specified |
| Feedback | Robotic arm movement. |
| Dataset | Not available |

### s1-031 — Kevric (2015)
| Field | Source text |
| --- | --- |
| Reference | Kevric, J., & Subasi, A. (2015).<br>The impact of Mspca signal de-<br>noising in real-time wireless<br>brain computer interface system.<br>Southeast Europe Journal of Soft<br>Computing, 4(1). |
| Application | Analyses with and without de-noising. |
| EEG technology | Mindwave Mobile Headset (one<br>channel). |
| Other technology | NA |
| Preprocessing | Multiscale Principal Component<br>Analysis (PCA) denoising. |
| Feature engineering | EEG signal is decomposed into<br>16 sub-band signals using 4-level<br>Wavelet Packet Decomposition<br>(WPD) and six statistical features<br>were extracted from each sub-<br>band, generating 96 features in<br>total. |
| Classification / other analysis | Offline analysis with Matlab: SVM,<br>Multi Layer Perceptron (MLP),<br>decision tree, random forest, kNN,<br>rotation forest. |
| Feedback | None |
| Dataset | Not available |

## PDF page 6
![Original Table S1 layout, PDF page 6](media/table-s1-page-06.png)

### s1-032 — Khan (2019)
| Field | Source text |
| --- | --- |
| Reference | Khan, J., Bhatti, M. H., Khan, U.<br>G., & Iqbal, R. (2019). Multiclass<br>EEG motor-imagery<br>classification with sub-band<br>common spatial patterns.<br>EURASIP Journal on Wireless<br>Communications and<br>Networking, 2019(1), 1-9. |
| Application | Methodological for multi-class MI<br>problem classification, i.e., MI task of<br>neutral, left and right hand imagination<br>of movement. |
| EEG technology | Emotiv EPOC+ for dry electrode<br>technology testing: 10/20<br>international system, 14<br>electrodes (AF3, AF4, F7, F3, F4,<br>F8, FC5, FC6, T7, T8, P7, P8, O1,<br>O2) plus 2 reference electrodes.<br>Wet electrode device: non<br>specified 8-channel (Fz, C3, Cz,<br>C4, P7, P3, Pz, P8) EEG device.<br>Sampling rate Emotiv EPOC+:<br>128Hz.<br>Sampling rate wet device: 256Hz. |
| Other technology | NA |
| Preprocessing | Filter bank decomposition of EEG<br>signal into sub-band. |
| Feature engineering | Feature extraction through CSP<br>and LDA, plus application of<br>sequential backward floating<br>selection (based on classifier best<br>accuracy). |
| Classification / other analysis | SVM, KNN, and Naïve Bayesian<br>Parzen Window. |
| Feedback | None |
| Dataset | Not available |

### s1-033 — Khan (2015)
| Field | Source text |
| --- | --- |
| Reference | Khan, M. J., Hong, K. S.,<br>Naseer, N., & Bhutta, M. R.<br>(2015, July). Motor imagery<br>performance evaluation using<br>hybrid EEG-NIRS for BCI. In<br>2015 54th Annual Conference of<br>the Society of Instrument and<br>Control Engineers of Japan<br>(SICE) (pp. 1150-1155). IEEE. |
| Application | Rehabilitation robot in an arm<br>movement paradigm. Use combined<br>EEG-NIRS for better<br>signal classification. |
| EEG technology | g-MOBIlab + biosignal<br>acquisition device. Six EEG<br>electrodes (Ag/AgCl) were placed<br>on the F3, F4, C3, C4, P3, and P4<br>brain location with reference to<br>Cz. |
| Other technology | Record simultaneously EEG and<br>near-infrared spectroscopy data. |
| Preprocessing | The alpha and beta bands were<br>acquired by band-pass filtering<br>the data between 8 - 12 Hz and<br>12 - 28 Hz. |
| Feature engineering | PSD. |
| Classification / other analysis | LDA classification. |
| Feedback | Visual feedback. |
| Dataset | Not available |

### s1-034 — Kim (2019)
| Field | Source text |
| --- | --- |
| Reference | Kim, H. H., & Jeong, J. (2019).<br>Decoding<br>electroencephalographic signals<br>for direction in brain-computer<br>interface using echo state<br>network and Gaussian readouts.<br>Computers in biology and<br>medicine, 110, 254-264. |
| Application | EEG decoder for user intention about<br>8 movement directions. |
| EEG technology | Emotiv Epoc + with 14 channels. |
| Other technology | NA |
| Preprocessing | ICA-based algorithm ADJUST to<br>remove artifacts; band-pass (1 -<br>64 Hz) and (55 - 65 Hz) notch<br>filter; autoregressive spectral<br>analysis. |
| Feature engineering | Not specified |
| Classification / other analysis | Echo state network with genetic<br>algorithm for parameter optimization<br>and Gaussian readouts to create<br>direction preferences. |
| Feedback | None |
| Dataset | Not available |

### s1-035 — Kong (2019)
| Field | Source text |
| --- | --- |
| Reference | Kong, W., Fu, S., Deng, B.,<br>Zeng, H., Zhang, J., & Guo, S.<br>(2019). Embedded BCI<br>Rehabilitation System for Stroke.<br>Journal of Beijing Institute of<br>Technology, 28(1), 35-41. |
| Application | Stroke rehabilitation. |
| EEG technology | Emotiv. |
| Other technology | EEG is transmitted to a Raspberry<br>Pi processing unit through<br>Bluetooth. |
| Preprocessing | Not specified |
| Feature engineering | FFT |
| Classification / other analysis | Not specified |
| Feedback | Visual feedback. |
| Dataset | Not available |

### s1-036 — LaFleur (2013)
| Field | Source text |
| --- | --- |
| Reference | LaFleur, K., Cassady, K., Doud,<br>A., Shades, K., Rogin, E., & He,<br>B. (2013). Quadcopter control in<br>three-dimensional space using a<br>noninvasive motor imagery-<br>based brain–computer interface.<br>Journal of neural engineering, 10<br>(4), 046003. |
| Application | Telepresence robotics: controling a<br>flying robot in the three-dimensional<br>physical space. |
| EEG technology | 64-channel EEG Neuroscan<br>Synamps 2. |
| Other technology | EEG is sent regularly<br>via wifi to the quadcopter robot to<br>update its movement, while the<br>quadcopter simultaneously<br>acquires video and sends it back<br>to the computer workstation. |
| Preprocessing | EEG signals were sampled at<br>1000 Hz and filtered from DC 200<br>Hz before they were imported into<br>BCI2000 with no spatial filtering. |
| Feature engineering | Not specified |
| Classification / other analysis | Electrode selection: C3 and C4<br>(BCI2000 offline analysis software).<br>Quantify the performance of the<br>system using a transfer rate metric<br>for asynchronous real-world BCI. |
| Feedback | Visual feedback was provided via<br>a forward facing camera on the<br>hull of the drone. |
| Dataset | Not available |

### s1-037 — Li (2019)
| Field | Source text |
| --- | --- |
| Reference | Li, Z., Yuan, Y., Luo, L., Su, W.,<br>Zhao, K., Xu, C., ... & Pi, M.<br>(2019). Hybrid brain/muscle<br>signals powered wearable<br>walking exoskeleton enhancing<br>motor ability in climbing stairs<br>activity. IEEE Transactions on<br>Medical Robotics and Bionics, 1<br>(4), 218-227. |
| Application | Lower limb exoskeleton hybrid control<br>achieved through an EEG and surface<br>EMG (electromiography) based BCI to<br>assist users in climbing stairs. |
| EEG technology | NeuroScan-NuAmps 40 channels<br>digital EEG recording device, of<br>which are used electrodes C3 and<br>C4. Cz is chosen as the reference.<br>Sampling rate: 500Hz. |
| Other technology | Delsys 2 channels EMG recording<br>device, and a powered<br>exoskeleton robot using Elmo<br>driver. |
| Preprocessing | Denoising: notch (50 Hz) and<br>band-pass (5 - 30 Hz) filters.<br>Sliding window of 200 ms. |
| Feature engineering | FFT to analyze time-frequency<br>features.<br>CSP to extract EEG signal<br>variance. |
| Classification / other analysis | During the training phase, the EEG<br>recognition accuracy is computed.<br>Back propagation NN (input layer, 2<br>hidden layers, and output layer -<br>softmax) to recognize the imagery<br>tasks. Mean square error is used to<br>define the loss function.<br>NB: the EMG signals have been used<br>only to adjust the exoskeleton gait. |
| Feedback | Exoskeleton movement. |
| Dataset | Not available |

## PDF page 7
![Original Table S1 layout, PDF page 7](media/table-s1-page-07.png)

### s1-038 — Liao (2014)
| Field | Source text |
| --- | --- |
| Reference | Liao, L. D., Wu, S. L., Liou, C.<br>H., Lu, S. W., Chen, S. A., Chen,<br>S. F., ... & Lin, C. T. (2014). A<br>novel 16-channel wireless<br>system for<br>electroencephalography<br>measurements with dry spring-<br>loaded sensors. IEEE<br>Transactions on Instrumentation<br>and Measurement, 63(6), 1545-<br>1555. |
| Application | Wireless and wearable multichannel<br>EEG measurement system. |
| EEG technology | Custom EEG wearable device<br>with adaptive cap based on the<br>10/20 international system.<br>The 16 electrodes (gold-coated)<br>are composed by spring-loaded<br>sensors with 8 probes that are<br>able to provide a contact with the<br>skin even having a great hair<br>volume. A rubber pad is added for<br>comfort. |
| Other technology | Acquisition module: pre-amplifier<br>unit, front-end ADC,<br>microcontroller unit, wireless unit.<br>Adaptable cap with elastic<br>material. |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Verify signal quality: detect<br>introduced distortion between wet<br>and proposed dry technology.<br>A user weared at the same time wet<br>and dry electrodes. The correlation<br>between the sensors was accessed.<br>A high correlation was detected<br>between the wet and dry electrodes.<br>Positioning the electrodes in the sites<br>Fpz, AFz, F8, F4, Fz, F3, F7, T7, T8,<br>C4, Cz, C3, P4, Pz, P3, and Oz, a<br>subject performed some<br>measurements with eyes closed, eye<br>blink, and teeth clenching. |
| Feedback | None |
| Dataset | Not available |

### s1-039 — Lin (2016)
| Field | Source text |
| --- | --- |
| Reference | Lin, B. S., Pan, J. S., Chu, T. Y.,<br>& Lin, B. S. (2016). Development<br>of a wearable motor-imagery-<br>based brain–computer interface.<br>Journal of medical systems, 40<br>(3), 1-8. |
| Application | Development of a wearable MI-based<br>BCI with novel active comb-based<br>electrodes. |
| EEG technology | 4 active comb-shaped dry<br>electrodes (C3, C4, Fz) located on<br>a cap according to the 10/20<br>system. |
| Other technology | NA |
| Preprocessing | Common average reference to<br>enhance the EEG signal. |
| Feature engineering | Power difference in mu rhytm on<br>C3 and C4. Mahalanobis<br>distances between the left/right MI<br>models derived from the EEG<br>power difference. |
| Classification / other analysis | Radial basis function neural network<br>for event classification. |
| Feedback | None |
| Dataset | Not available |

### s1-040 — Lin (2014)
| Field | Source text |
| --- | --- |
| Reference | Lin, C. L., Chu, T. Y., Wu, P. J.,<br>Wang, C. A., & Lin, B. S. (2014,<br>August). Design of wearable<br>brain computer interface based<br>on motor imagery. In 2014 Tenth<br>International Conference on<br>Intelligent Information Hiding and<br>Multimedia Signal Processing<br>(pp. 33-36). IEEE. |
| Application | A wearable motor-imagery-based BCI<br>system with the least number of EEG<br>channels was developed. In this<br>system, the<br>wearable mechanical design and the<br>wireless EEG acquisition module were<br>designed for measuring real time EEG<br>in daily life. |
| EEG technology | Custom wireless EEG acquisition<br>module, and 3 novel dry EEG<br>sensors (C3, C4, and Fz<br>according to the 10/20<br>international system) to maintain<br>good skin-electrode contact. |
| Other technology | Bluetooth for communication. |
| Preprocessing | Modified common average<br>reference to enhance EEG<br>components. |
| Feature engineering | Normal EEG power in mu rhythm. |
| Classification / other analysis | Multivariate distribution to<br>discriminate motor imagery<br>conditions (detect left hand MI). |
| Feedback | None |
| Dataset | Not available |

### s1-041 — Lisi (2016)
| Field | Source text |
| --- | --- |
| Reference | Lisi, G., Hamaya, M., Noda, T., &<br>Morimoto, J. (2016, May). Dry-<br>wireless EEG and asynchronous<br>adaptive feature extraction<br>towards a plug-and-play co-<br>adaptive brain robot interface. In<br>2016 IEEE International<br>Conference on Robotics and<br>Automation (ICRA) (pp. 959-<br>966). IEEE. |
| Application | Novel asynchronous adaptive BCI<br>based on a dry-wireless headset, to<br>trigger the movement of a lower limb<br>exoskeleton robot by foot motor<br>imagery. |
| EEG technology | Quick-20 (used F7, Fp1, Fp2, F8,<br>F3, Fz, F4, C3, Cz, P8, P7, Pz,<br>P4, T3, P3, O1, O2, C4, T4) dry-<br>wireless headset (Cognionics, Inc)<br>plus reference and ground<br>electrodes. |
| Other technology | Bluetooth for communication.<br>XoR lower limb exoskeleton robot. |
| Preprocessing | Bandpass filtering (7 - 30 Hz). |
| Feature engineering | CSP for feaure extraction plus<br>feature adaptation and<br>visualization. |
| Classification / other analysis | Logistic regression classifier. |
| Feedback | Exoskeleton control. |
| Dataset | Not available |

### s1-042 — Lisi (2018)
| Field | Source text |
| --- | --- |
| Reference | Lisi, G., Rivela, D., Takai, A., &<br>Morimoto, J. (2018). Markov<br>switching model for quick<br>detection of event related<br>desynchronization in EEG.<br>Frontiers in neuroscience, 12,<br>24. |
| Application | Propose a model for quick detection of<br>ERD desynchronization in EEG.<br>Possible applications in<br>neurorehabilitation. |
| EEG technology | Quick-20 drywireless headset<br>(Cognionics, Inc), 19 channels<br>(F7, Fp1, Fp2, F8, F3, Fz, F4, C3,<br>Cz, P8, P7, Pz, P4, T3, P3, O1,<br>O2, C4, T4).<br>Sampling rate: 500 Hz. |
| Other technology | NA |
| Preprocessing | Filter (8 - 49 Hz), downsample at<br>100 Hz. |
| Feature engineering | CSP. |
| Classification / other analysis | Markov Switching Model to detect<br>ERD elicited by MI. |
| Feedback | None |
| Dataset | Not available |

### s1-043 — Liu (2021)
| Field | Source text |
| --- | --- |
| Reference | Liu, Y., Habibnezhad, M., &<br>Jebelli, H. (2021). Brain-<br>computer interface for hands-<br>free teleoperation of construction<br>robots. Automation in<br>Construction, 123, 103523. |
| Application | Translate human brain signals into<br>robotic commands in the context of<br>construction sites.<br>Offline training and robotic<br>manipulation (online) phases with<br>conditions right, left and stop. |
| EEG technology | Wearable EEG system Emotiv<br>Flex with 32 channels.<br>Sampling rate: 128 Hz. |
| Other technology | Unmanned ground vehicle robot.<br>Design of a Robotic Operating<br>System (ROS) environment.<br>Communication between devices<br>through the TCP/IP<br>communication protocol. |
| Preprocessing | Offline training noise removal:<br>bandpass filter (0.5 - 45 Hz) and<br>discrete wavelet transform<br>adaptive filter.<br>Online phase: bandpass filter (0.5<br>- 45 Hz). |
| Feature engineering | Offline and online training: filter<br>bank common spatial pattern to<br>extract ERS and ERD spatial<br>patterns. |
| Classification / other analysis | Offiline training: SVM as single<br>predictive model. 108 SVM models<br>were developed to classify the 108<br>training datasets. Afterwards, these<br>models have been blended through<br>an ensemble algorithm to provide a<br>final classification.<br>Online phase: prediction through<br>ensemble model.<br>They apply a kNN algorithm to<br>counteract the possible loss of<br>wirlessly transmitted data due to<br>typical construction site interferences.<br>Develop a 2 command certainty<br>evaluation algorithm to avoid errors<br>(based on prior knowledge on the<br>EEG input). |
| Feedback | Robotic command execution. |
| Dataset | Not available |

## PDF page 8
![Original Table S1 layout, PDF page 8](media/table-s1-page-08.png)

### s1-044 — Lo (2016)
| Field | Source text |
| --- | --- |
| Reference | Lo, C. C., Chien, T. Y., Chen, Y.<br>C., Tsai, S. H., Fang, W. C., &<br>Lin, B. S. (2016). A wearable<br>channel selection-based brain-<br>computer interface for motor<br>imagery detection. Sensors, 16<br>(2), 213. |
| Application | Wearable channel selection-based<br>(built in) BCI for MI detection. |
| EEG technology | Front-end EEG wearable device<br>constituted by 8 retractable comb-<br>shaped dry active electrodes to<br>record the signal from hairy sites.<br>The electrodes are F3, C3, P3,<br>O1,<br>F4, C4, P4, and O2 (according to<br>the 10/20 international system).<br>Wireless EEG acquisition module:<br>analog multiplexer, analog CAR<br>filter circuit, functional/reference<br>switcher, EEG amplifier circuit,<br>skin-electrode interface<br>impedance test circuit,<br>microprocessor, wireless<br>transmission module. |
| Other technology | Back-end host system (tablet<br>provided with Windows 8 OS)<br>communicating with the front-end<br>through means of Bluetooth.<br>BCI monitoring program deployed<br>with Microsoft C#. |
| Preprocessing | Biquad tweaked Butterworth type<br>filter to maintain the 8 - 13 Hz<br>frequencies. |
| Feature engineering | Average EEG power of the first 3<br>s computed for each training cycle<br>(power baseline).<br>Selection of the channel providing<br>the majority of information on<br>ERD due to MI of left/right hand. |
| Classification / other analysis | The ERD drives the MI detection.<br>EEG signal quality provided by the<br>proposed electrodes are compared<br>with standard wet ones: perform<br>standard alpha rhythm experiment on<br>channel Oz and verify that the<br>performances of the 2 electrode<br>types are similar; test on a SSVEP<br>paradigm, which ensures that the<br>peaks of flashing light is correctly<br>captured; MI experiment with C3<br>(correlation between the electrode<br>results). |
| Feedback | None |
| Dataset | Not available |

### s1-045 — Looned (2014)
| Field | Source text |
| --- | --- |
| Reference | Looned, R., Webb, J., Xiao, Z.<br>G., & Menon, C. (2014).<br>Assisting drinking with an<br>affordable BCI-controlled<br>wearable robot and electrical<br>stimulation: a preliminary<br>investigation. Journal of<br>neuroengineering and<br>rehabilitation, 11(1), 1-13. |
| Application | Assess feasibility of assisting patiens<br>affected by neurological disorders<br>(upper extremities) through portable<br>assistive technologies.<br>Provide means through which perform<br>a real-life task (drinking water from<br>glass). |
| EEG technology | Emotiv (128 Hz).<br>Open source software for EEG<br>signal processing (BCI2000). |
| Other technology | Custom robotic arm orthosis.<br>EMPI300 functional electrical<br>stimulator from DJO Global.<br>Blueetooth for communication. |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Not specified |
| Feedback | Cursor movement.<br>Robotic arm orthosis movement. |
| Dataset | Not available |

### s1-046 — Mahmood (2021)
| Field | Source text |
| --- | --- |
| Reference | Mahmood, M., Kwon, S., Kim,<br>H., Kim, Y. S., Siriaraya, P.,<br>Choi, J., ... & Yeo, W. H. (2021).<br>Wireless Soft Scalp Electronics<br>and Virtual Reality System for<br>Motor Imagery‐Based Brain–<br>Machine Interfaces. Advanced<br>Science, 8(19), 2101129. |
| Application | Wireless, real-time control of a virtual<br>reality game. |
| EEG technology | Own made portable, wireless, soft<br>scalp electronics with 6 EEG<br>channels: Fz, C5, C3, C4, C6, and<br>POz. |
| Other technology | Composed of: 1) multiple flexible<br>microneedle electrodes for<br>mounting on the hairy scalp, 2)<br>laser-machined stretchable and<br>flexible interconnects, 3) a low-<br>profile, flexible circuit. Inclusion of<br>a virtual reality (VR) component.<br>EEG data were recorded using a<br>custom application running on an<br>Android Tablet (Samsung Galaxy<br>Tab S4), using Bluetooth Low<br>Energy wireless communication. |
| Preprocessing | 3rd-order Butterworth bandpass<br>filter (4 - 33 Hz) and segmented<br>into 4 s windows with a 50%<br>overlap between consecutive<br>windows. |
| Feature engineering | PSD estimation using the Welch<br>method. |
| Classification / other analysis | SVM and CNN classifiers (4 class). |
| Feedback | Visual feedback. |
| Dataset | Available upon request |

### s1-047 — Mattia (2020)
| Field | Source text |
| --- | --- |
| Reference | Mattia, D., Pichiorri, F.,<br>Colamarino, E., Masciullo, M.,<br>Morone, G., Toppi, J., ... &<br>Molinari, M. (2020). The<br>Promotoer, a brain-computer<br>interface-assisted intervention to<br>promote upper limb functional<br>motor recovery after stroke: a<br>study protocol for a randomized<br>controlled trial to test early and<br>long-term efficacy and to identify<br>determinants of response. BMC<br>neurology, 20(1), 1-13. |
| Application | Study protocol. Propose a Promotoer<br>system: EEG-based BCI for post<br>stroke rehabilitation. |
| EEG technology | g.MOBIlab (g.tec medical<br>engineering GmbH Austria). |
| Other technology | The Promoter is also equipped<br>with a computer, a screen for the<br>therapist feedback (for the EEG<br>activity and EMG activity<br>monitoring) and screen for the<br>ecological feedback to the<br>participant. |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Not specified |
| Feedback | Ecological feedback. |
| Dataset | Not available |

### s1-048 — Mitocaru (2021)
| Field | Source text |
| --- | --- |
| Reference | Mitocaru, A., Poboroniuc, M. S.,<br>Irimia, D., & Baciu, A. (2021,<br>October). Comparison Between<br>Two Brain Computer Interface<br>Systems Aiming to Control a<br>Mobile Robot. In 2021<br>International Conference on<br>Electromechanical and Energy<br>Systems (SIELMEN) (pp. 1-5).<br>IEEE. |
| Application | Control of a mobile robotic platform<br>using the Steady State Visually<br>Evoked Potential and the Motor<br>Imagery methods. |
| EEG technology | They used both wired (g.USBamp<br>and 8 g.SAHARA dry active<br>electrodes) and wireless EEG.<br>The wireless device is a 32-<br>channel g.Nautilus. |
| Other technology | Lynxmotion A4wd1 mobile robotic<br>platform. |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Not specified |
| Feedback | Control of a mobile robot. |
| Dataset | Not available |

### s1-049 — Mladenov (2012)
| Field | Source text |
| --- | --- |
| Reference | Mladenov, T., Kim, K., &<br>Nooshabadi, S. (2012, June).<br>Accurate motor imagery based<br>dry electrode brain-computer<br>interface system for consumer<br>applications. In 2012 IEEE 16th<br>International Symposium on<br>Consumer Electronics (pp. 1-4).<br>IEEE. |
| Application | BCI consumer grade application<br>based on 2 dry active electrodes. |
| EEG technology | Emotiv EPOC chosing only C3<br>and C4 electrodes to conduct a MI<br>experiment.<br>Sampling rate: 128 Hz. |
| Other technology | Bluetooth for communication. |
| Preprocessing | Components above 40 Hz filtered<br>out.<br>CAR plus baseline, zero-mean,<br>and unit variance normalization. |
| Feature engineering | FFT and (Infinite Impulse<br>Response) IIR tuned to specific<br>rhytms to extract ERD and ERS<br>information. |
| Classification / other analysis | Not specified |
| Feedback | Object move across the screen<br>depending on the provided<br>command. |
| Dataset | Not available |

## PDF page 9
![Original Table S1 layout, PDF page 9](media/table-s1-page-09.png)

### s1-050 — Mwata-Velu (2021)
| Field | Source text |
| --- | --- |
| Reference | Mwata-Velu, T. Y., Ruiz-Pinales,<br>J., Rostro-Gonzalez, H., Ibarra-<br>Manzano, M. A., Cruz-Duarte, J.<br>M., & Avina-Cervantes, J. G.<br>(2021). Motor imagery<br>classification based on a<br>recurrent-convolutional<br>architecture to control a hexapod<br>robot. Mathematics, 9(6), 606. |
| Application | Real-time embedded MI-based BCI<br>system applied to hexapod robot for<br>testing locomotion imagery<br>commands. |
| EEG technology | Emotiv EPOC+ (using F3, F4,<br>FC5, and FC6). |
| Other technology | Altera SoCKit development board<br>and a hexapod robot. |
| Preprocessing | Low-pass filter (85 Hz cutoff),<br>bandpass filter (0.16 - 43 Hz),<br>band-stop filter (50 - 60 Hz). Mu<br>rhythm considered for further<br>analysis. |
| Feature engineering | CNN-LSTM architecture to<br>conduct both feature extraction<br>and data classification. |
| Classification / other analysis | CNN-LSTM architecture to conduct<br>both feature extraction and data<br>classification.<br>Qualitative and quantitative analysis. |
| Feedback | Movement of a hexapod robot. |
| Dataset | Custom dataset and public<br>dataset https://www.nature.<br>com/articles/sdata2018211 for<br>comparison. |

### s1-051 — Parikh (2020)
| Field | Source text |
| --- | --- |
| Reference | Parikh, D., & George, K. (2020,<br>November). Quadcopter Control<br>in Three-Dimensional Space<br>Using SSVEP and Motor<br>Imagery-Based Brain-Computer<br>Interface. In 2020 11th IEEE<br>Annual Information Technology,<br>Electronics and Mobile<br>Communication Conference<br>(IEMCON) (pp. 0782-0785).<br>IEEE. |
| Application | Mathematical modeling and numerical<br>simulation of a quadcopter and using<br>MI and SSVEP based BCI. |
| EEG technology | Emotiv EPOC+ (and EmotivPro for<br>signal processing).<br>Employed electrodes: C1, Cz, C2,<br>O1, Oz, O2 with Fz as reference<br>and ground at AFz. |
| Other technology | DJI Flight Simulator. |
| Preprocessing | Low-pass filter (40 Hz cutoff). |
| Feature engineering | Not specified |
| Classification / other analysis | Not specified |
| Feedback | Virtual quadcopter controlling. |
| Dataset | Not available |

### s1-052 — Paszkiel (2020)
| Field | Source text |
| --- | --- |
| Reference | Paszkiel, S., & Dobrakowski, P.<br>(2020). Brain–computer<br>technology‐based training<br>system in the field of motor<br>imagery. IET Science,<br>Measurement & Technology, 14<br>(10), 1014-1018. |
| Application | Training system for MI upper limb<br>generation. |
| EEG technology | Emotiv Epoc Flex using electrodes<br>C3, FC5, C4, FC8, T7, P3, Oz,<br>Cpz, P4, T8, FCz, F4, Cz for the<br>training session and electrodes<br>C3, C4, Cz, CP{1,2,5,6}, FC<br>{1,2,5,6,z} for the monitoring<br>session. |
| Other technology | MyoWare muscle sensor device. |
| Preprocessing | Common average reference and<br>Laplacian filtering. |
| Feature engineering | FFT. |
| Classification / other analysis | Not specified |
| Feedback | None |
| Dataset | Not available |

### s1-053 — Permana (2019)
| Field | Source text |
| --- | --- |
| Reference | Permana, K., Wijaya, S. K., &<br>Prajitno, P. (2019, November).<br>Controlled wheelchair based on<br>brain computer interface using<br>Neurosky Mindwave Mobile 2. In<br>AIP Conference Proceedings<br>(Vol. 2168, No. 1, p. 020022).<br>AIP Publishing LLC. |
| Application | Wheelchair control through MI-based<br>BCI. |
| EEG technology | NeuroSky Mindwave Mobile 2<br>headset using FP1 electrode only. |
| Other technology | Bluetooth transmission to<br>wheelchair micro-controller. |
| Preprocessing | Not specified |
| Feature engineering | Not specified |
| Classification / other analysis | Not specified |
| Feedback | Wheelchair control. |
| Dataset | Not available |

### s1-054 — Peterson (2020)
| Field | Source text |
| --- | --- |
| Reference | Peterson, V., Galván, C.,<br>Hernández, H., & Spies, R.<br>(2020). A feasibility study of a<br>complete low-cost consumer-<br>grade brain-computer interface<br>system. Heliyon, 6(3), e03425. |
| Application | Applicability and feasibility study on<br>OpenBCI devices in real-life out-of-<br>laboratory environments.<br>Encourage motor function (affordable<br>BCI) rehabilitation at home. |
| EEG technology | EEG signal recording through<br>OpenBCI Cyton + Daisy Module<br>and Electrocap System II (Fz, F3,<br>F4, F7, F8, Cz, C3, C4, T3, T4,<br>Pz, P3, P4, T5, T6 wet electrodes,<br>reference and ground on earlobes,<br>125 Hz sampling rate).<br>Recording through OpenViBE free<br>software (running on Linux OS). |
| Other technology | EMG monitoring through OpenBCI<br>Ganglion (4 channels, 200 Hz<br>sampling rate) board and<br>Myoware sensors.<br>Recording through OpenBCI GUI<br>free software (running on<br>Windows OS).<br>USB Dongle for wirless<br>transmission. |
| Preprocessing | During EEG signal acquisition:<br>3rd order Butterworth filter (0.5 -<br>45 Hz).<br>Post processing: backward-<br>forward bandpass 5th order<br>Butterworth filter (1 - 40 Hz).<br>IIR notch filter (50 Hz) and 5th<br>order Butterworth high-pass filter<br>(10 Hz) to remove noise from<br>EMG signal. |
| Feature engineering | Penalized time-frequency band<br>common spatial pattern<br>(PTFBCSP) for MI detection.<br>Generalized sparse discriminant<br>analysis is used for both feature<br>selection and classification. |
| Classification / other analysis | Generalized sparse discriminant<br>analysis is used for both feature<br>selection and classification.<br>The analysis was conducted both<br>online and offline to evaluate the<br>performance of the system.<br>The motor imagery ability of a single<br>subject has been accessed through<br>the KVIQ-10 questionnaire. |
| Feedback | None |
| Dataset | See: https://github.<br>com/vpeterson/MI-OpenBCI |

### s1-055 — Peterson (2019)
| Field | Source text |
| --- | --- |
| Reference | Peterson, V., Wyser, D.,<br>Lambercy, O., Spies, R., &<br>Gassert, R. (2019). A penalized<br>time-frequency band feature<br>selection and classification<br>procedure for improved motor<br>intention decoding in<br>multichannel EEG. Journal of<br>neural engineering, 16(1),<br>016019. |
| Application | Novel approach for motor intention<br>detection enhancement by automatic<br>selection of subject-specific spatio-<br>temporal-spectral features.<br>Scenario: BCI-based functional hand<br>motor rehabilitation. |
| EEG technology | eego(TM) rt Ant Neuro. |
| Other technology | NA |
| Preprocessing | Penalized time-frequency band CSP: raw signal decomposed in T temporal windows, which are split in F<br>frequency bands, spatial features extracted through CSP.<br>Optimal feature selection and classification contemporaneally performed through generalized sparse LDA. |
| Feature engineering | [Empty source cell] |
| Classification / other analysis | [Empty source cell] |
| Feedback | None |
| Dataset | Own dataset not available + BCI<br>competition III dataset IVa and<br>BCI competition IV dataset IIb. |

## PDF page 10
![Original Table S1 layout, PDF page 10](media/table-s1-page-10.png)

### s1-056 — Priyatno (2022)
| Field | Source text |
| --- | --- |
| Reference | Priyatno, S. B., Prakoso, T., &<br>Riyadi, M. A. (2022).<br>Classification of motor imagery<br>brain wave for bionic hand<br>movement using multilayer<br>perceptron. Sinergi, 26(1), 57-64. |
| Application | Bionic hand control application. |
| EEG technology | Muse headband 2: 10/20<br>international system, 4 goldplated<br>cup bipolar electrodes (TP9, AF7,<br>AF8, TP10). The Fpz electrode is<br>used only as a reference. |
| Other technology | Bluetooth connection with a<br>Raspberry Pi. |
| Preprocessing | Not specified |
| Feature engineering | Mean absolute power extracted<br>through FFT application. |
| Classification / other analysis | Multilayer perceptron (ReLU<br>activation function, Adam optimizer)<br>to classify 5 conditions: release, key<br>grip, finger point, open precision,<br>spoon hold. |
| Feedback | Bionic hand movement. |
| Dataset | Not available |

### s1-057 — Quiles (2020)
| Field | Source text |
| --- | --- |
| Reference | Quiles, E., Suay, F., Candela,<br>G., Chio, N., Jiménez, M., &<br>Álvarez-Kurogi, L. (2020). Low-<br>cost robotic guide based on a<br>motor imagery brain–computer<br>interface for arm assisted<br>rehabilitation. International<br>journal of environmental<br>research and public health, 17<br>(3), 699. |
| Application | MI-BCI controlled low-cost robotic<br>guide for assisted rehabilitation of arm<br>movements. |
| EEG technology | Enobio 8: medically certified 8<br>dry/wet electrodes wearable<br>device with flexible positioning of<br>the electrodes. The authors used<br>the F3, F4, C3, Cz, C4, T7, T8,<br>and Pz according to the 10/20<br>international standard. Moreover,<br>reference and ground were placed<br>on the earlobe.<br>Sampling rate: 500Hz.<br>BCI2000 for rehabilitation guide<br>control. |
| Other technology | Metallic aluminum and 3D printed<br>rehabilitation guide allowing<br>rehabilitaiton of different arm<br>movements. Gears are present to<br>allow movements and rotations<br>plus a motor controlled through a<br>driver or H-bridge (BD6231F-E2).<br>Through a NI-6210 acquisition<br>card, LabVIEW controls the device<br>movent. Battery alimented.<br>Wristbands adapted to the single<br>subject.<br>Bluetooth for communication. |
| Preprocessing | Bandpass filtering (2 - 100Hz)<br>and notch filtering (50 Hz).<br>SNR improvement through<br>Laplacian filtering on C3, Cz, and<br>C4. |
| Feature engineering | Estimation of sensorimotor<br>rhythms and power spectrum to<br>finally obtain the maximum<br>entropy on C3, Cz, C4. |
| Classification / other analysis | t-test comparison of experiment 1<br>and 2 results: tha action-action<br>strategy of experiment 2 seems to<br>provide better performances in terms<br>of BCI control.<br>95% of the subjects seem to have<br>had a good experience according to a<br>questionnaire, especially the<br>wearable EEG device did not provide<br>discomfort.<br>Limitation: the participation of the<br>experimentation was mandatory for<br>one of the authors' course<br>completion. |
| Feedback | Rehabilitation guide movement. |
| Dataset | Not available |

### s1-058 — Riyadi (2021)
| Field | Source text |
| --- | --- |
| Reference | Riyadi, M. A., Setiawan, I., &<br>Amir, A. (2021, September).<br>EEG Multiclass Signal<br>Classification Based on<br>Subtractive Clustering-ANFIS<br>and Wavelet Packet<br>Decomposition. In 2021<br>International Conference on<br>Electrical and Information<br>Technology (IEIT) (pp. 81-86).<br>IEEE. |
| Application | Left/right hand MI with EEG headband<br>to promote BCI for disabled people. |
| EEG technology | Muse headband 2: 10/20<br>international system, 4 goldplated<br>cup bipolar electrodes (TP9, AF7,<br>AF8, TP10). |
| Other technology | NA |
| Preprocessing | ICA for noise removal and Z-<br>score normalization. |
| Feature engineering | Wavelet Packet Decomposition<br>(db4), using signals at alpha and<br>beta rhythms on channels AF7<br>and AF8. The authors consider<br>statistical features (e.g., range<br>and standard deviation of signal<br>amplitude, signal spectrum<br>strength values). |
| Classification / other analysis | ANFIS method and the Subtractive<br>Clustering. |
| Feedback | None |
| Dataset | Not available |

### s1-059 — Rodriguez-Ugarte (2018)
| Field | Source text |
| --- | --- |
| Reference | Rodriguez-Ugarte, M. D. L. S.,<br>Iáñez, E., Ortiz-Garcia, M., &<br>Azorín, J. M. (2018). Effects of<br>tDCS on real-time BCI detection<br>of pedaling motor imagery.<br>Sensors, 18(4), 1136. |
| Application | Online BCI that distinguishes between<br>two different cognitive neural states<br>(relax and pedaling MI) to strengthen<br>the cortical excitability over M1 and<br>the cerebro-cerebellar pathway by<br>means of transcranial direct current<br>stimulation (tDCS) configuration and<br>thus better detect lower limb motor<br>imagery in real time. |
| EEG technology | StarStim R32 (Neuroelectrics).<br>Device connected through a USB<br>isolator to the computer. Based on<br>the 10/10 system, the EEG signals<br>were acquired from 30 channels<br>(P7, P4, CZ, PZ, P3, P8, O1, O2,<br>C2, C4, F4, FP2, FZ, C3, F3, FP1,<br>C1, OZ, PO4, FC6, FC2, AF4,<br>CP6, CP2, CP1, CP5, FC1, FC5,<br>AF3, and PO3) with two reference<br>electrodes (CMS and DRL) at a<br>frequency rate of 500 Hz. |
| Other technology | NA |
| Preprocessing | 4th-order Butterworth high-pass<br>filter with cut-off frequency 0.05<br>Hz. Notch filter(50 Hz). 4th-order<br>Butterworth low-pass used to<br>eliminate the power line<br>interference at 50 Hz. 4th order<br>Butterworth low-pass filter with<br>cut-off frequency of 45 Hz.<br>Laplacian spacial filter.<br>Only Cz, CP1, CP2, C1, C2, C3,<br>C4, FC1 and FC2 were<br>considered. |
| Feature engineering | Nine features (the powers at each<br>electrode optimal frequency). |
| Classification / other analysis | SVM classifier. |
| Feedback | Real-time positive feedback about<br>performance using the output<br>from the BCI. |
| Dataset | Not available |

### s1-060 — Rodríguez-Ugarte (2017)
| Field | Source text |
| --- | --- |
| Reference | Rodríguez-Ugarte, M., Angulo-<br>Sherman, I. N., Iáñez, E., Ortiz,<br>M., & Azorín, J. M. (2017,<br>November). Preliminary study of<br>pedaling motor imagery<br>classification based on EEG<br>signals. In 2017 International<br>Symposium on Wearable<br>Robotics and Rehabilitation<br>(WeRob) (pp. 1-2). IEEE. |
| Application | Preliminary study: comparison of SVM<br>and LDA classifiers on delta, mu and<br>beta frequency bands. |
| EEG technology | StarStimR32. |
| Other technology | NA |
| Preprocessing | Bandpass (0.05 - 30 Hz) filter.<br>ICA to remove artifacts (e.g.<br>blinking). |
| Feature engineering | Not specified |
| Classification / other analysis | SVM and LDA to detect pedaling vs<br>rest. |
| Feedback | None |
| Dataset | Not available |

### s1-061 — Shajil (2020)
| Field | Source text |
| --- | --- |
| Reference | Shajil, N., Mohan, S., Srinivasan,<br>P., Arivudaiyanambi, J., &<br>Arasappan Murrugesan, A.<br>(2020). Multiclass classification<br>of spatially filtered motor imagery<br>EEG signals using convolutional<br>neural network for BCI based<br>applications. Journal of Medical<br>and Biological Engineering, 40<br>(5), 663-672. |
| Application | Multiclass CNN classification for<br>spatial filtered EEG-based MI-BCIs. |
| EEG technology | Enobio 20 wireless system, dry<br>unipolar electrodes. The authors<br>used the F3, Fz, F4, FC5,<br>FC1, FC2, FC6, C3, C1, CZ, C2,<br>C4, CP5, CP1, CP2, and CP6<br>electrodes. A reference electrode<br>was placed on the right ear lobe.<br>Sampling rate: 500Hz. |
| Other technology | Acquisition through OpenViBE. |
| Preprocessing | Bandpass filtering (0 - 125 Hz)<br>and notch filtering (50 Hz) during<br>recording.<br>Channel selection: C3, C1, Cz,<br>C2, C4.<br>Bandpass filtering through<br>Butterworth 5th-order filtering: (i)<br>considering 1 - 100 Hz, (ii)<br>considering 8 - 30 Hz.<br>The spatial resolution was<br>increased through CSP. |
| Feature engineering | Not specified |
| Classification / other analysis | Data representation in a 2D image<br>considering the spectrogram of the<br>filtered signals.<br>Data augmentation through image<br>flipping.<br>A CNN was used for classification of<br>binary conditions (left/right hand<br>fisting MI) and of multi-class problem<br>(left/right hand fisting,both hands<br>fisting or both foot tapping MI). |
| Feedback | None |
| Dataset | Not available |

## PDF page 11
![Original Table S1 layout, PDF page 11](media/table-s1-page-11.png)

### s1-062 — Shajil (2020)
| Field | Source text |
| --- | --- |
| Reference | Shajil, N., Sasikala, M., &<br>Arunnagiri, A. M. (2020,<br>October). Deep learning<br>classification of two-class motor<br>imagery EEG signals using<br>transfer learning. In 2020<br>International Conference on e-<br>Health and Bioengineering<br>(EHB) (pp. 1-4). IEEE. |
| Application | Exploit transfer learning for MI based<br>BCI considering 3 pre-trained CNN<br>models.<br>The analysis uses a custom dataset<br>and the BCI competition IV dataset 2a. |
| EEG technology | Wireless EEG system provided<br>with dry electrodes (C3, C4, Cz)<br>plus a reference electrode placed<br>on the right earlobe. |
| Other technology | NA |
| Preprocessing | Signal sampling to 500 Hz and<br>notch filtered (50 Hz).<br>5th order IIR Butterworth filter (8 -<br>30 Hz) application.<br>Short time Fourier Transform is<br>applied to obtain 2D images<br>representing the time and<br>frequency components of the<br>signals. The channel images are<br>stacked togheter and then passed<br>as inputs to the DL models. |
| Feature engineering | AlexNet, ResNet50, and<br>InceptionV3 are used as pre-<br>trained CNN models. |
| Classification / other analysis | The same (feature engineering)<br>architectures are used to classify the<br>left/right hand MI conditions,<br>considering a transfer learning<br>strategy. |
| Feedback | None |
| Dataset | Own dataset not available and<br>BCI competition IV dataset 2a. |

### s1-063 — Simon (2022)
| Field | Source text |
| --- | --- |
| Reference | Simon, C., & Ruddy, K. L. (2022,<br>February). A wireless, wearable<br>Brain-Computer Interface for<br>neurorehabilitation at home; A<br>feasibility study. In 2022 10th<br>International Winter Conference<br>on Brain-Computer Interface<br>(BCI) (pp. 1-6). IEEE. |
| Application | Study the feasibility of employing EEG<br>wearable technologies in home<br>environments. |
| EEG technology | 16 channel EEG cap with dry<br>contact electrodes (Cumulus,<br>Belfast, UK). Reference<br>(disposable) electrodes were<br>placed on the mastoids. |
| Other technology | Bluetooth for communication.<br>OpenViBE for Graz-BCI like<br>protocol execution. |
| Preprocessing | Butterworth (8 - 30 Hz), 5th order<br>bandpass ripple of 1Hz. |
| Feature engineering | Not specified |
| Classification / other analysis | CSP and LDA for binary condition<br>classification. |
| Feedback | Bar going up or down depending<br>by the given command. |
| Dataset | Not available |

### s1-064 — Tang (2020)
| Field | Source text |
| --- | --- |
| Reference | Tang, X., Li, W., Li, X., Ma, W., &<br>Dang, X. (2020). Motor imagery<br>EEG recognition based on<br>conditional optimization empirical<br>mode decomposition and multi-<br>scale convolutional neural<br>network. Expert Systems with<br>Applications, 149, 113285. |
| Application | EEG-MI for intelligent wheelchair BCI<br>system: decode left and right hand<br>motor imagination to provide a left or<br>right wheelchair movement. |
| EEG technology | Emotiv EPOC+.<br>Employed electrodes: F3, F4,<br>FC5, FC6, T7, T8 plus 2 reference<br>electrodes.<br>Sampling rate: 128Hz. |
| Other technology | Intelligent wheelchair. |
| Preprocessing | Denoising: abnormal sample<br>removal, baseline correction,<br>bandpass filtering (8 - 30 Hz).<br>Conditional empirical mode<br>decomposition for single<br>electrode signal denoising, based<br>on the correlation between the<br>original signal and the obtained<br>intrinsic mode functions. |
| Feature engineering | Time-domain feature extraction<br>through 1D convolution plus<br>between channel information to<br>capture ERD/ERS. |
| Classification / other analysis | Own dataset: each of the 5 subject<br>data divided in training and test sets<br>according to the 4:1 ratio.<br>BCI Competition IV dataset 2b for<br>performance evaluation: the<br>proposed method has better results<br>in respect to benchmark algorithms.<br>1DCNN, 2DCNN and !D multi scale<br>CNN (1DMSCNN) for EEG signal<br>classification. The 1DMSCNN<br>achieves the best performances.<br>Average signal accuracy and<br>standard error computation plus ROC<br>and AUC. |
| Feedback | On final online experiment (after<br>own dataset and BCI competition<br>IV testing): wheelchair<br>straight/left/right movement. |
| Dataset | Only the BCI Competition IV<br>dataset 2b is available online. |

### s1-065 — Tariq (2018)
| Field | Source text |
| --- | --- |
| Reference | Tariq, M., Trivailo, P. M., &<br>Simic, M. (2018). Motor imagery<br>based EEG features visualization<br>for BCI applications. Procedia<br>computer science, 126, 1936-<br>1944. |
| Application | Application to BCI robotic foot<br>movement considering the use of<br>OpenViBE. |
| EEG technology | EEG neurofeedback (24-channel)<br>BrainMaster Discovery 24E. |
| Other technology | Robotic foot.<br>OpenViBE for visualization of data<br>in offline mode. |
| Preprocessing | Bandpass filtered using 5th-order<br>Butterworth filter (8 - 11 Hz) for<br>mu and (12 - 30 Hz) for beta<br>rhythms. |
| Feature engineering | Band power features. ERD and<br>ERS patterns and spectral<br>analysis based on FFT. |
| Classification / other analysis | No classification: evaluation of<br>OpenVibe for offline/online analysis. |
| Feedback | None |
| Dataset | Not available |

### s1-066 — Tiwari (2020)
| Field | Source text |
| --- | --- |
| Reference | Tiwari, S., Goel, S., & Bhardwaj,<br>A. (2020, July). Machine learning<br>approach for the classification of<br>EEG signals of multiple imagery<br>tasks. In 2020 11th International<br>Conference on Computing,<br>Communication and Networking<br>Technologies (ICCCNT) (pp. 1-<br>7). IEEE. |
| Application | Classification of multiple imagery<br>tasks. |
| EEG technology | Muse headband 2: 10/20<br>international system, 4 goldplated<br>cup bipolar electrodes (TP9, AF7,<br>AF8, TP10). The Fpz electrode is<br>used only as a reference. |
| Other technology | NA |
| Preprocessing | In-built notch filtering. |
| Feature engineering | FFT and DWT to extract PSD of<br>delta, theta, alpha and beta<br>rhythms. |
| Classification / other analysis | Logistic Regression and Quadratic<br>Discriminant Analysis. |
| Feedback | None |
| Dataset | Not available |

### s1-067 — Triana Guzmán (2019)
| Field | Source text |
| --- | --- |
| Reference | Triana Guzmán, N., Orjuela-<br>Cañón, Á. D., & Jutinico Alarcon,<br>A. L. (2019, October).<br>Incremental training of neural<br>network for motor tasks<br>recognition based on brain-<br>computer interface. In<br>Iberoamerican Congress on<br>Pattern Recognition (pp. 610-<br>619). Springer, Cham. |
| Application | Incremental training proposal for BCI<br>systems. Comparison with traditional<br>cross-validation techniques. |
| EEG technology | Nautilus system (g.Tec medical<br>engineering GmbH, Schiedlberg,<br>Austria) at 250 Hz. |
| Other technology | NA |
| Preprocessing | C3, Cz, and C4 selected.<br>Butterworth bandpass filter (0.5 -<br>60 Hz). |
| Feature engineering | Spectral power. |
| Classification / other analysis | MLP classification of left/right hand<br>and resting state. |
| Feedback | None |
| Dataset | Not available |

## PDF page 12
![Original Table S1 layout, PDF page 12](media/table-s1-page-12.png)

### s1-068 — Venot (2021)
| Field | Source text |
| --- | --- |
| Reference | Venot, T., Corsi, M. C., Saint-<br>Bauzel, L., & de Vico Fallani, F.<br>(2021, November). Towards<br>multimodal BCIs: the impact of<br>peripheral control on motor<br>cortex activity and sense of<br>agency. In 2021 43rd Annual<br>International Conference of the<br>IEEE Engineering in Medicine &<br>Biology Society (EMBC) (pp.<br>5876-5879). IEEE. |
| Application | Analyses of the link between sense of<br>agency and motor imagination. |
| EEG technology | Enobio 8: medically certified 8<br>dry/wet electrodes wearable<br>device with flexible positioning of<br>the electrodes. The authors used<br>the Cz, FC1, C1, CP1, P3, CP5,<br>C3, and FC5 electrodes.<br>Sampling rate: 500Hz.<br>Considering a bandwidth of 0-<br>60Hz. |
| Other technology | Tobii Pro X3 eye tracking device<br>plus Kinect v1.<br>Projector for virtual robot<br>visualization. |
| Preprocessing | ICA through EEGLAB toolbox for<br>MATLAB. |
| Feature engineering | PSD estimation through Welch's<br>method, considering the alpha<br>and beta rhythms. |
| Classification / other analysis | Permutation student t-test statistical<br>analyses through Brainstorm on the<br>different conditions of motor activity,<br>eye gaze and no activity.<br>The active conditions revealed a<br>higher sense of agency, but there<br>were no significant differences<br>between these two conditions. The<br>authors observed that gaze control<br>affect the motor cortex activity.<br>Similar areas involved with motor<br>imagery seemed to be solicited.<br>The authors set the experiment<br>considering only a right-handed<br>configuration and suggest it as a<br>limitation of their work. |
| Feedback | Virtual robotic arm movement on<br>screen. |
| Dataset | Not available |

### s1-069 — Verma (2019)
| Field | Source text |
| --- | --- |
| Reference | Verma, P., Heilinger, A., Reitner,<br>P., Grünwald, J., Guger, C., &<br>Franklin, D. (2019, October).<br>Performance investigation of<br>brain-computer interfaces that<br>combine EEG and fNIRS for<br>motor imagery tasks. In 2019<br>IEEE International Conference<br>on Systems, Man and<br>Cybernetics (SMC) (pp. 259-<br>263). IEEE. |
| Application | Investigate the performance of BCIs<br>by combining EEG and fNIRS<br>modalities. |
| EEG technology | Hybrid EEG-fNIRS device: g.<br>Nautilus fNIRS (g.tec) with 15<br>EEG gel electrodes. |
| Other technology | NA |
| Preprocessing | Bandpass filter (0.5 - 30 Hz) and<br>notch filter (48 - 52 Hz). |
| Feature engineering | EEG and fNIRS processing offline<br>with Matlab and g.BSanalyze (g.<br>tec). EEG signals filtered in the<br>mu and beta band using a 4th<br>order recursive Butterworth<br>bandpass filter from 8 - 25 Hz. |
| Classification / other analysis | CSP and PCA for dimensionality<br>reduction.<br>LDA as meta classifier (different<br>combinations of EEG and fNIRS<br>modalities). |
| Feedback | None |
| Dataset | Not available |

### s1-070 — Vourvopoulos (2019)
| Field | Source text |
| --- | --- |
| Reference | Vourvopoulos, A., Jorge, C.,<br>Abreu, R., Figueiredo, P.,<br>Fernandes, J. C., & Bermudez i<br>Badia, S. (2019). Efficacy and<br>brain imaging correlates of an<br>immersive motor imagery BCI-<br>driven VR system for upper limb<br>motor rehabilitation: A clinical<br>case report. Frontiers in human<br>neuroscience, 13, 244. |
| Application | Case study for the assessment of the<br>efficacy of EEG-based MI-BCI-VR<br>system for the rehabilitation of upper<br>limbs after stroke. |
| EEG technology | NeuRow BCI-VR system EEG<br>data acquisition through Enobio 8,<br>medically certified 8 dry/wet<br>electrodes wearable device with<br>flexible positioning of the<br>electrodes. The authors used the<br>FC5, FC6, C1, C2, C3, C4, CP5,<br>CP6 electrodes.<br>Sampling rate: 500Hz. |
| Other technology | Blueetooth for communication.<br>Data streaming through<br>Reh@Panel for virtual<br>environment control.<br>Visual feedback through Oculus<br>Rift DK1 HMD.<br>Vibrotactile feedback through a<br>custom module made of a pair of<br>tubes that the participant had to<br>take into his hands, vibrating<br>through the use of an Arduino<br>Mega 2560 board and vibrating<br>motors.<br>NeuRow: first-person self-paced<br>(no cuing) BCI game to increase<br>ecological validity. Based on<br>Unity. |
| Preprocessing | Online analysis: bandpass<br>filtering (8 - 30 Hz), maximization<br>of inter-signal differences through<br>CSP.<br>Offline analysis: EEGLAB toolbox<br>usage for high-pass filtering at 1<br>Hz, line noise and harmonics<br>removal (50 Hz). Bad channel<br>rejection, data re-referenced to<br>the average. Eye blinking and<br>motion artifacts removal through<br>ICA (ICLabel plug-in). |
| Feature engineering | Offline analysis: PSD estimation<br>through Welch's method for alpha,<br>beta, theta, and gamma rhythms.<br>The alpha PSD was extracted<br>from an initial resting-state phase.<br>ERD/ERS were computed across<br>the mu and beta rhythms on the<br>C3 and C4 electrodes.<br>The lateralization index was<br>accessed. |
| Classification / other analysis | LDA classifier for the left/right hand<br>conditions discrimination.<br>Its output was used as input to an<br>adaptive performance engine.<br>Notice that the patient was also<br>submitted to fMRI controls.<br>Results show improvements and<br>recovery of motor functions.<br>Limitation: a single participant and<br>the absence of a control group. There<br>is also a great variability in the band<br>power, which may be not completely<br>representative of the final results. |
| Feedback | Visual feedback through VR,<br>Auditory feedback in game,<br>Vibrotactile feedback for hand<br>stimulation. |
| Dataset | Available upon request |

### s1-071 — Vourvopoulos (2019)
| Field | Source text |
| --- | --- |
| Reference | Vourvopoulos, A., Niforatos, E.,<br>& Giannakos, M. (2019,<br>September). EEGlass: An EEG-<br>eyeware prototype for ubiquitous<br>brain-computer interaction. In<br>Adjunct proceedings of the 2019<br>ACM international joint<br>conference on pervasive and<br>ubiquitous computing and<br>proceedings of the 2019 ACM<br>international symposium on<br>wearable computers (pp. 647-<br>652). |
| Application | Preliminary study on an innovative<br>EEG device integrated to eyeglasses<br>for ubiquitous Human Machine<br>Interaction (HMI), tested on a single<br>subject. |
| EEG technology | Custom EEG-eyeware (EEGlass):<br>plastic frame adaptable to Google<br>Glass HMD, embedded EEG<br>system Cyton Biosensing Board<br>(OpenBCI). The electrodes were<br>placed on TP9 and TP10<br>according to the 10/10<br>international system. Another<br>electrode was placed on the<br>glabella and 2 electrodes were<br>used as reference and ground<br>touching the opposite sides of the<br>nose.<br>Enobio 8: medically certified 8<br>dry/wet electrodes wearable<br>device with flexible positioning of<br>the electrodes. The authors used<br>Fpz, C3, C4, and Pz. Moreover,<br>reference and ground were placed<br>on the right earlobe. |
| Other technology | Bluetooth for communication.<br>OpenVibe for simultaneous signal<br>acquisition from the standard and<br>custom devices. |
| Preprocessing | High pass filtering at 1 Hz<br>(baseline drift removal), line noise<br>and harmonic removal (50 Hz). |
| Feature engineering | PSD estimation through Welch's<br>method on delta, theta, alpha, and<br>beta rhythms.<br>ERD/ERS extraction on the C3<br>and C4 electrodes for the<br>standard device, and on the TP9<br>and TP10 electrodes for the<br>custom one. |
| Classification / other analysis | Verify if the results obtained through<br>a "standard" device can be<br>approximated by the proposed<br>solution.<br>t-test comparison of average ERD<br>taken from lateral electrodes of the 2<br>devices (TP9 vs C3, and TP10 vs C4)<br>verifies that there is a detection of<br>motor movement in both devices with<br>different amplitudes and spatial<br>resolution. |
| Feedback | None |
| Dataset | Not available (preliminary study<br>on a single subject) |

## PDF page 13
![Original Table S1 layout, PDF page 13](media/table-s1-page-13.png)

### s1-072 — Wang (2017)
| Field | Source text |
| --- | --- |
| Reference | Wang, H., & Bezerianos, A.<br>(2017). Brain‐controlled<br>wheelchair controlled by<br>sustained and brief motor<br>imagery BCIs. Electronics<br>Letters, 53(17), 1178-1180. |
| Application | Wheelchair precise control through MI<br>based BCI. |
| EEG technology | 3D printed wireless 24 dry sensors<br>EEG headset acquisition system<br>(Cognionics, Inc., USA).<br>Reference channels placed on the<br>mastoids.<br>Sampling rate: 250 Hz. |
| Other technology | Robotic wheelchair. |
| Preprocessing | Bandpass filtering (0.5 - 30 Hz)<br>directly from Cognionics<br>acquisition SW.<br>Spatial filtering through Common<br>Average Reference (CAR) and<br>band pass filtering (8 - 12 Hz) to<br>extract the mu rhythm. |
| Feature engineering | CSP for future extraction. |
| Classification / other analysis | SVM to classify left/right hand and<br>both hands imagination. |
| Feedback | Wheelchair movement. |
| Dataset | Not available |

### s1-073 — Wu (2016)
| Field | Source text |
| --- | --- |
| Reference | Wu, S. L., Liu, Y. T., Chou, K. P.,<br>Lin, Y. Y., Lu, J., Zhang, G., ... &<br>Lin, C. T. (2016, July). A motor<br>imagery based brain-computer<br>interface system via swarm-<br>optimized fuzzy integral and its<br>application. In 2016 IEEE<br>International Conference on<br>Fuzzy Systems (FUZZ-IEEE)<br>(pp. 2495-2500). IEEE. |
| Application | Enahnce BCI performance, usability<br>and safety through a novel<br>classification technique. |
| EEG technology | Custom wireless device with dry<br>electrodes (C3, Cz, C4). The<br>reference electrodes were placed<br>on the earlobes. |
| Other technology | Bluetooth for communication. |
| Preprocessing | Filter bank (1 - 30 Hz) to extract<br>the delta, theta, alpha and beta<br>rhythms. |
| Feature engineering | Employ sub-band CSP to extract<br>features from each of the rhythms. |
| Classification / other analysis | Classification (left/right hand MI) is<br>performed on each of the obtained<br>feature sets through multiple LDA.<br>Afterwards, the classifiers are<br>combined through fuzzy integration<br>(Sugeno and Chouquet integrals).<br>PSO is employed to assign<br>confidence levels to the classifiers<br>(ROC curve optimization). |
| Feedback | Accuracy reported on screen as a<br>bar.<br>Robotic arm grasps a glass on the<br>left or right depending on a free<br>given command. |
| Dataset | Not available |

### s1-074 — Xu (2020)
| Field | Source text |
| --- | --- |
| Reference | Xu, B., Li, W., He, X., Wei, Z.,<br>Zhang, D., Wu, C., & Song, A.<br>(2020). Motor imagery based<br>continuous teleoperation robot<br>control with tactile feedback.<br>Electronics, 9(1), 174. |
| Application | BCI-based continuous teleoperation<br>robot control system with tactile<br>feedback. |
| EEG technology | g.MOBIlab (g.tec portable<br>acquisition system API for g.<br>USBamp): C3, FC3, CP3, C5, C4,<br>FC4, CP4, and C6.<br>Sampling rate: 256 Hz. |
| Other technology | Wireless portable acquisition.<br>EEG signals acquired from the<br>amplifier using the BCI2000<br>software by Bluetooth.<br>Robotic arm moved through the<br>control signal in real time. |
| Preprocessing | CAR filter. |
| Feature engineering | Not specified |
| Classification / other analysis | Autoregressive (AR) model. |
| Feedback | Visual and vibrotactile feedback. |
| Dataset | Not available |

### s1-075 — Yang (2018)
| Field | Source text |
| --- | --- |
| Reference | Yang, B., Tang, J., Guan, C., &<br>Li, B. (2018, July). Motor imagery<br>EEG recognition based on<br>FBCSP and PCA. In<br>International Conference on<br>Brain Inspired Cognitive Systems<br>(pp. 195-205). Springer, Cham. |
| Application | Propose a Filter Bank CSP algorithm,<br>avoiding the problem of manually<br>adjusting the frequency range<br>selected caused by individual<br>differences when using traditional<br>CSP algorithm. |
| EEG technology | g.Nautilus-8 wireless (dry<br>electrodes). |
| Other technology | NA |
| Preprocessing | Band-pass filtering (0.05 - 200<br>Hz). |
| Feature engineering | CSP for feature extraction and<br>ICA for feature vector<br>dimensionality reduction. |
| Classification / other analysis | SVM and KNN. Classification on own<br>dataset and on BCI competition iV<br>dataset 1, subject c,d,e,g.<br>Tasks considered: left and right hand<br>MI. |
| Feedback | None |
| Dataset | Not available |

### s1-076 — Yang (2020)
| Field | Source text |
| --- | --- |
| Reference | Yang, D., Nguyen, T. H., &<br>Chung, W. Y. (2020). A<br>Synchronized Hybrid Brain-<br>Computer Interface System for<br>Simultaneous Detection and<br>Classification of Fusion EEG<br>Signals. Complexity, 2020. |
| Application | Synchronized hybrid BCI system for<br>simultaneous detection and<br>classification of fusion EEG signals. |
| EEG technology | High-density wireless EEG<br>headset (Cognionics Inc.).<br>Employed electrodes: C3 and C4.<br>Sampling rate: 500Hz. |
| Other technology | NA |
| Preprocessing | Bandpass filtering (1 - 50 Hz) on<br>the signal plus to extract mu<br>rhythm (8 - 13 Hz) and SSVEP<br>signals (6.6 - 9.6 Hz).<br>FastICA to extract the signals. |
| Feature engineering | Features in the time and<br>frequency domain with the<br>wavelet transform. |
| Classification / other analysis | CNN to detect multiple mental tasks. |
| Feedback | None |
| Dataset | Available upon request |

### s1-077 — Yusoff (2018)
| Field | Source text |
| --- | --- |
| Reference | Yusoff, M. Z., Mahmoud, D.,<br>Malik, A. S., & Bahloul, M. R.<br>(2018). Discrimination of four<br>class simple limb motor imagery<br>movements for brain–computer<br>interface. Biomedical Signal<br>Processing and Control, 44, 181-<br>190. |
| Application | Simple limb MI for the development of<br>a MI-based BCI. |
| EEG technology | Enobio 8: medically certified 8<br>dry/wet electrodes wearable<br>device with flexible positioning of<br>the electrodes, according to the<br>10/20 international system.<br>Employed electrodes: C3, Cz, and<br>C4.<br>Sampling rate: 500Hz. |
| Other technology | NA |
| Preprocessing | Reduce SNR: bandpass filtering<br>(0.5 - 30 Hz) using a 3rd-order<br>Butterworth filter, and CAR filter.<br>Reduce data dimensionality:<br>selection of C3, Cz, and C4<br>channels plus data segmentation. |
| Feature engineering | Compare energy, entropy, and<br>absolute values of alpha and beta<br>rhythms derived from (i) discrete<br>wavelet transform application<br>(Symlets 5) or (ii) Empirical Mode<br>Decomposition (EMD)<br>computation. |
| Classification / other analysis | Use Feed Forward Back Propagation<br>Neural Network to predict 4 motor<br>imagery tasks (left/right hand/foot<br>MI). The NN had 1 input, 1 hidden<br>and 1 output layer. The authors<br>tested different neuron sizes and<br>activation functions.<br>The EMD extracted features allowed<br>better performances of the BCI.<br>The discrimination of left/right foot MI<br>was particularly difficult.<br>Inter-subject variability was observed. |
| Feedback | None |
| Dataset | Not available |

### s1-078 — Zhang (2019)
| Field | Source text |
| --- | --- |
| Reference | Zhang, S., Yuan, S., Huang, L.,<br>Zheng, X., Wu, Z., Xu, K., & Pan,<br>G. (2019). Human mind control<br>of rat cyborg’s continuous<br>locomotion with wireless brain-<br>to-brain interface. Scientific<br>reports, 9(1), 1-12. |
| Application | Brain machine interface from the<br>human brain to a rat implanted with<br>microelectrodes, which integrated<br>EEG-based MI and brain stimulation<br>to realize human mind control of the<br>rat continuous locomotion. |
| EEG technology | Emotiv Epoc. |
| Other technology | Recorded wirelessly transmitted to<br>a host computer through Bluetooth<br>and further processed with Emotiv<br>SDK. |
| Preprocessing | Not specified |
| Feature engineering | Power spectrum and CSP. |
| Classification / other analysis | Not specified |
| Feedback | Human mind control of the rat’s<br>continuous locomotion. |
| Dataset | Available upon request |

### s1-079 — Zhang (2018)
| Field | Source text |
| --- | --- |
| Reference | Zhang, X., Yao, L., Sheng, Q. Z.,<br>Kanhere, S. S., Gu, T., & Zhang,<br>D. (2018, March). Converting<br>your thoughts to texts: Enabling<br>brain typing via deep feature<br>learning of eeg signals. In 2018<br>IEEE international conference on<br>pervasive computing and<br>communications (PerCom) (pp.<br>1-10). IEEE. |
| Application | Motor imagery BCI system for typing.<br>The testing considers both a public<br>available from literature and custom<br>dataset. |
| EEG technology | Wired EEG public dataset and<br>wireless EEG.<br>The wireless EEG is an Emotiv<br>Epoc + with 14 channels. |
| Other technology | TCP for signal transmission. |
| Preprocessing | Not specified |
| Feature engineering | A novel hybrid deep neural<br>network that combines the<br>benefits of both Convolutional<br>Neural Networks (CNNs) and<br>Recurrent Neural Networks<br>(RNNs). |
| Classification / other analysis | Quantify intent in EEG signals<br>through Pearson Correlation<br>Coefficient.<br>Extreme Gradient Boosting classifier<br>for intent recognition. |
| Feedback | Typing interface constituted by<br>blocks, controlled by motor<br>imagery through up, down, left,<br>right imagination and eyes closed<br>conditions. |
| Dataset | Physionet EEG motor<br>movement/imagery database.<br>Own dataset not available. |

## PDF page 14
![Original Table S1 layout, PDF page 14](media/table-s1-page-14.png)

### s1-080 — Zhang (2019)
| Field | Source text |
| --- | --- |
| Reference | Zhang, Y., Zhang, X., Sun, H.,<br>Fan, Z., & Zhong, X. (2019).<br>Portable brain-computer<br>interface based on novel<br>convolutional neural network.<br>Computers in biology and<br>medicine, 107, 248-256. |
| Application | Design of a portable dry-electrode and<br>wireless BCI to use in MI paradigms<br>(left and right hand MI). |
| EEG technology | Custom EEG portable headset<br>integrated to headphones, with dry<br>electrodes (copper probe like<br>comb, gold surface), ADC<br>(ADS1298, Texas Instruments)<br>and wireless microprocessor<br>(Nordic nRF51822).<br>The electrodes corresponded to<br>C3, C4, O1, and O2. Reference<br>and ground were designed to be<br>on the left and right earlobes,<br>respectively. |
| Other technology | Data trained for classification on<br>Nvidia GTX1060 GPU with<br>CUDA9.<br>Bluetooth for communication. |
| Preprocessing | Software used: MATLAB.<br>Denoising: band-pass (0.5 - 100<br>Hz) IIR filter and notch filter (50<br>Hz). |
| Feature engineering | Feature extraction through<br>wavelet packet decomposition.<br>Feature selection: features<br>involving only alpha and beta<br>rhythms. |
| Classification / other analysis | Analyses of alpha waves for<br>recording system validation:<br>comparison between the custom<br>system and the SynAmps2 system<br>(Neuroscan Co., Ltd) revealed similar<br>results.<br>CNN (5-layers) for classification:<br>Adam optimizer, minimization of the<br>cross entropy loss function |
| Feedback | Visual feedback on screen in<br>respect to correct imagination (at<br>a second session after training). |
| Dataset | Not available |

### s1-081 — Zhou (2015)
| Field | Source text |
| --- | --- |
| Reference | Zhou, B., Wu, X., Lv, Z., Zhang,<br>L., & Zhang, C. (2015,<br>December). Independent<br>component analysis combined<br>with compressed sensing for<br>EEG compression in BCI. In<br>2015 10th International<br>Conference on Information,<br>Communications and Signal<br>Processing (ICICS) (pp. 1-4).<br>IEEE. |
| Application | Propose EEG compression technique<br>to reduce the amount of transmission<br>data. |
| EEG technology | 8 channels: Fp1, Fp2, C3, Cz, C4,<br>O3, Oz, O4 sampled at 250 Hz. |
| Other technology | NA |
| Preprocessing | Bandpass filtered (8 - 30 Hz),<br>covering mu and beta rhythm<br>bands. |
| Feature engineering | Data compression implemented<br>by ICA combined with<br>compressed sensing. |
| Classification / other analysis | The proposed EEG compression<br>scheme is compared with the<br>traditional compressed sensing<br>compression scheme. The two<br>system schemes have the similar<br>classification accuracy. The amount<br>of transmission data can be reduced<br>by 75%. |
| Feedback | None |
| Dataset | Not available |

### s1-082 — Zhuang (2019)
| Field | Source text |
| --- | --- |
| Reference | Zhuang, J., Geng, K., & Yin, G.<br>(2019). Ensemble learning based<br>brain–computer interface system<br>for ground vehicle control. IEEE<br>Transactions on Systems, Man,<br>and Cybernetics: Systems, 51<br>(9), 5392-5404. |
| Application | Ground vehicle control. |
| EEG technology | Emotiv Epoc. |
| Other technology | EEG signals from the testing<br>subject are transmitted to the PC<br>via Bluetooth. |
| Preprocessing | Bandpass filter (7 - 40 Hz).<br>Wavelet and canonical correlation<br>analysis used for artifact removal<br>and improving signal-to-noise<br>ratio. |
| Feature engineering | CSP. |
| Classification / other analysis | 4 class MI classification with SVM,<br>CNN, ensemble learning. |
| Feedback | None |
| Dataset | Not available |

### s1-083 — Zich (2015)
| Field | Source text |
| --- | --- |
| Reference | Zich, C., De Vos, M., Kranczioch,<br>C., & Debener, S. (2015).<br>Wireless EEG with individualized<br>channel layout enables efficient<br>motor imagery training. Clinical<br>Neurophysiology, 126(4), 698-<br>710. |
| Application | MI neurofeedback can be realized with<br>a bipolar channel pair. To reduce the<br>number of channels to two a<br>longitudinal study was performed over<br>four days of MI practice.ٝ On days 2–4<br>practice took place in an everyday<br>environment. |
| EEG technology | Day 1 training with high-density<br>EEG system (94 electrodes), day<br>2-4: modified Emotiv (easy cap<br>with 5 electrodes, channels C3,<br>C4 and FCz). |
| Other technology | Also record EMG. Day 1: lab<br>environment, Days 2-4: noisy<br>office room. Data recorded with<br>OpenViBE. |
| Preprocessing | Bandpass filtered (8 - 30 Hz). |
| Feature engineering | CSP and ICA channel selection<br>for 94-channel EEG recordings<br>from the first day. |
| Classification / other analysis | Data analysis offline using EEGLAB<br>and BCILAB. OpenViBE used to<br>calculate the single-trial classification<br>both online and offline.<br>ERD analyses is also provided. |
| Feedback | Neurofeedback. |
| Dataset | Not available |

### s1-084 — Zich (2015)
| Field | Source text |
| --- | --- |
| Reference | Zich, C., Schweinitz, C.,<br>Debener, S., & Kranczioch, C.<br>(2015, October). Multimodal<br>evaluation of motor imagery<br>training supported by mobile<br>EEG at home: A case report. In<br>2015 IEEE International<br>Conference on Systems, Man,<br>and Cybernetics (pp. 3181-<br>3186). IEEE. |
| Application | Explore functional and structural<br>changes using a multimodal<br>framework after four weeks of MI<br>neurofeedback training. |
| EEG technology | High-density EEG and<br>electromyogram (EMG) data were<br>acquired with sintered Ag/AgCl<br>electrodes and BrainAmp<br>amplifiers. Low-density EEG data<br>were recorded at the<br>participant’s home from 24<br>Ag/AgCl electrodes embedded<br>into an elastic cap (Easycap,<br>Herrsching, Germany) using a<br>mobile EEG amplifier<br>(mBrainTrain, Belgrade, Serbia). |
| Other technology | Record also MRI data. |
| Preprocessing | Bandpass filter (8 - 30 Hz), ICA<br>for eye blinking removal. |
| Feature engineering | CSP. |
| Classification / other analysis | LDA analysis and classification. |
| Feedback | Online neurofeedback. |
| Dataset | Not available |
