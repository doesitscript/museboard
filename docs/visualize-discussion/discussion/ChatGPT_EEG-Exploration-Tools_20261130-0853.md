> From: https://chatgpt.com/c/6b0d49a6-9068-83ea-8df6-3f9b54f0e9c6

# you asked

message time: 2026-11-30 04:02:44

I’m collecting EEG data. Right now I am conceptualizing or in other words also exploring methods for determining how I want to perform exploratory experiments.

So, with my first target, I just wanna create a delta and collect everything that is different than that baseline, and just collect it all, and then tag that and then like tag that difference and collect everything that’s different there, being very comprehensive in my collection, knowing that it would capture a lot, but at least in this way, I would have a high likelihood of capturing within that capture, what I’m looking for, even though I won’t know exactly exactly what it is. That is important to me, I would know that likely it is inside of there because I’m doing live capture, and I’ll know that the scenario in which I’m operating in that that comparison scenario, because that is under my control, knowing exactly that it will within that second run contain what I’m looking for just not being clear to me at that point what it looks like that I’m that is most important, but Thai to the key indicators in that second round I won’t know those yet, but I will know that is inside there.

So I thought about how I would perform that delta and I know that there’s python library I can help with that, but I realize something, I’m probably gonna wanna do a lot of comparisons between the baseline and the comparison run, and I’ll probably want to visualize things.

So that led me to thinking about how something like Prometheus and it’s in its graphing tools, would be perfect for creating visuals between the two or doing math to experiment with different graphs that could help me to serve as kind of a scratch area for me to manipulate different visual graphs or understandings of different data points in relationships between them between my own comparison data and but also in correlation to the baseline data. And I realized I would also want to likely experiment with overlaying the two runs, and I thought about even comparing or trying to align them so that their amplitude and wavelengths were potentially for lapping and and I realize that maybe they wouldn’t perfectly well they probably would have different wavelengths in the amplitude, but I might want to use that as a sandbox and and perform transforms on the data to make maybe make them appear like they overlap a little bit easier and so while I’m experimenting, that might help me to capture different data like that. But on all I said to myself, something like Prometheus would be really great for this kind of thing because it’s maintain data. And to visualize.

So I’d be using that in kind of a non-prescriptive way. But I got me thinking, there’s gotta be there or they’re probably our products, ideally open source ones that are designed for what I’m looking at doing that probably make it or have features to ingest streams live for instance even if I want to see that so I could have my baseline and then I could even stream the comparison run for instance, and I could even maybe even apply transforms as it came in for doing experimenting for instance, I might even be able to have several different experiments happening with different transformations or different collection methods, and I could even have like multiple visualizations of experiments being on my screen at once as I’m trying to work through exploratory work that I’m at at this point. So that’s my questions if I’m right on my hunch and if you can direct me, give me some direction one way or another if I should be looking into something else more feasible or more suited for what I’m doing.

---

# chatgpt response

Your intuition is right, and I think you're approaching this from a productive direction. You're essentially describing an **interactive signal exploration environment**, rather than a traditional EEG analysis application.

What makes your approach interesting is that you aren't starting with a hypothesis about what a particular neurological signal looks like. You're starting with a known experimental condition and trying to discover which characteristics of the signal distinguish that condition from a baseline.

You want the tooling to support discovery rather than prescribe what you should be looking for.

There are entire areas of signal processing and scientific computing that overlap with what you're describing\:

- **Exploratory signal analysis** — discovering meaningful characteristics without predefined features.
- **Differential signal analysis** — identifying differences between experimental conditions.
- **Time-frequency analysis** — discovering changes in frequency, amplitude and timing simultaneously.
- **Signal registration and alignment** — transforming signals to make their underlying characteristics more comparable.
- **Online signal processing** — applying transformations and analysis to live incoming data.
- **Feature discovery** — identifying potentially meaningful characteristics that could eventually become inputs to machine learning models.

And there are open-source tools that are considerably better suited to this than Prometheus alone.

## 1. What I envision you building

Conceptual architecture — preserve the original recordings while experimenting with multiple representations of the same data.

The important architectural decision is that you wouldn't commit to one processing pipeline. You would have multiple processing pipelines operating on the same source data, potentially simultaneously, with each providing a different perspective on what is happening.

That's very close to how you described wanting to use Prometheus and its graphing tools as a scratch area.

## 2. Open-source tools I would investigate

These are ranked according to their suitability for your exploratory work, rather than their popularity in neuroscience generally.

**1\. [Timeflux](https://timeflux.io/) — Best architectural fit**

A Python-based framework specifically designed for live biosignal acquisition and processing.

- Parallel processing pipelines
- YAML-defined execution graphs
- Live browser-based monitoring
- Recording and replay
- Custom Python processing nodes
- Lab Streaming Layer integration

[GitHub](https://github.com/timeflux/timeflux) · [Documentation](https://doc.timeflux.io/en/stable/)

Timeflux is particularly interesting for you because it separates processing operations into configurable nodes and uses familiar Python libraries underneath, including SciPy, Pandas, Xarray and Scikit-learn.  [timeflux.io](https://timeflux.io/?utm_source=chatgpt.com) [Timeflux 0.16.0 documentation](https://doc.timeflux.io/en/stable/index.html?utm_source=chatgpt.com)

---

**2\. [Bonsai](https://bonsai-rx.org/) — Best visual experimentation environment**

A visual reactive programming environment used in neuroscience research.

- Visually connect processing operations
- Branch incoming data into multiple experiments
- Inspect streams at different processing stages
- Synchronize heterogeneous sensor streams
- Visualize results in real time

[Website and documentation](https://bonsai-rx.org/)

Bonsai is especially close to your idea of experimenting interactively without having to develop an entirely new application for each experiment. Its underlying ecosystem is primarily .NET rather than Python.  [Open Ephys](https://open-ephys.org/bonsai?utm_source=chatgpt.com) [Bonsai](https://bonsai-rx.org/?utm_source=chatgpt.com) [PubMed Central (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4389726/?utm_source=chatgpt.com)

---

**3\. [MNE-Python](https://mne.tools/) — Best scientific analysis foundation**

An extensive Python library designed specifically for EEG and MEG data.

- Baseline comparisons
- Frequency decomposition
- Signal filtering
- Artifact identification
- Statistical comparisons
- Time-frequency transformations

[Analysis tutorials](https://mne.tools/stable/auto_tutorials/intro/10_overview.html) · [GitHub](https://github.com/mne-tools/mne-python)

MNE gives you scientifically established building blocks rather than requiring you to implement all the mathematics yourself. It also has a data model designed around recordings, channels, events and experimental trials.  [MNE 1.13.2 documentation](https://mne.tools/stable/auto_tutorials/intro/10_overview.html?utm_source=chatgpt.com) [Frontiers](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2013.00267/full?utm_source=chatgpt.com)

---

**4\. [PlotJuggler](https://github.com/facontidavide/PlotJuggler) — Closest to your Prometheus scratchpad concept**

A general-purpose interactive time-series visualization tool originally popular in robotics.

- Drag-and-drop time-series plotting
- Multiple simultaneous graphs
- Live and recorded data
- Custom mathematical transformations
- Signal overlays

This is not EEG-specific, which may actually be an advantage during your early exploratory phase.

---

**5\. [HoloViz Panel](https://panel.holoviz.org/) — Best for building your own research workspace**

A Python framework for creating interactive scientific dashboards.

- Interactive transformation parameters
- Multiple linked visualizations
- Python functions behind interactive controls
- Custom research interfaces
- Streaming visualizations

This would give you the most freedom to develop your own experimental methodology over time.

---

**6\. [OpenViBE](https://openvibe.inria.fr/) — Best established visual BCI experimentation tool**

Designed specifically for brain-computer interface research.

- Visual signal processing pipelines
- EEG acquisition
- Signal transformations
- Real-time processing
- Feature extraction and classification

Worth investigating for its established experimental workflows.

### Capability comparison

| Tool | Live processing | Visual experimentation | EEG specialization | Python extensibility |
|--------|--------|--------|--------|--------|
| Timeflux | Excellent | Moderate | High | Excellent |
| Bonsai | Excellent | Excellent | Moderate | Indirect |
| MNE-Python | Via extensions | Moderate | Excellent | Excellent |
| PlotJuggler | Excellent | Excellent | Low | Limited |
| HoloViz Panel | High | Excellent\* | Low | Excellent |
| OpenViBE | Excellent | High | Excellent | Available |
| Prometheus/Grafana | High | High | None | Indirect |

\*Requires you to build the interface. Ratings are my qualitative assessment of suitability, not measured performance benchmarks.

## 3. Your idea of manipulating waveforms to discover differences

This part of your question deserves particular attention because there is an established body of mathematics dedicated to doing almost exactly what you're describing.

I've created a small interactive demonstration below to illustrate how your experimental sandbox could work.

## Interactive EEG comparison sandbox

Synthetic signals for exploring amplitude, timing and waveform transformations.

Baseline

Experiment

Amplitude scaling ×

*（可调节滑块：范围 0.3 – 1.7，步长 0.01）*

Time shift  s

*（可调节滑块：范围 -1.5 – 1.5，步长 0.01）*

Time scaling ×

*（可调节滑块：范围 0.6 – 1.4，步长 0.01）*

Vertical offset

*（可调节滑块：范围 -1 – 1，步长 0.01）*

- [ ] Display remaining difference

[Example alignment] [Reset]

Try pressing **Example alignment**\. Notice how much of the difference disappears, while a localized difference remains.

That remaining difference is known as the **residual signal**\.

It could become another dataset for you to investigate independently. Equally interesting, the transformations required to achieve the alignment might themselves contain useful information.

There are specific mathematical techniques I'd encourage you to explore\:

| Technique | What it could help you discover |
|--------|--------|
| Cross-correlation | How far signals are shifted in time |
| Dynamic time warping (DTW) | Similar patterns occurring at different speeds |
| Amplitude normalization | Similar waveform shapes at different magnitudes |
| Fourier transform (FFT) | Differences in frequency composition |
| Wavelet transform | Localized changes in frequency over time |
| Hilbert transform | Instantaneous phase and amplitude |
| Coherence analysis | Frequency-specific relationships between electrodes |
| Residual analysis | Differences remaining after a particular transformation |

One important limitation: aligning independent EEG recordings this way can artificially manufacture similarities. I would treat alignment as one experimental branch, not as a mandatory preprocessing step.

## 4. The technology that could tie all of this together: Lab Streaming Layer

**[Lab Streaming Layer (LSL)](https://labstreaminglayer.readthedocs.io/)** is potentially the most important architectural discovery for your project.

Think of it as something loosely comparable to a specialized message bus designed for scientific sensor data, with built-in time synchronization.

Rather than connecting each experimental application directly to your MUSE device, you could publish the data once and allow independent applications to subscribe to it.

You can also replay previous recordings as if they were live streams using MNE-LSL.  [Labstreaminglayer 1.13 documentation](https://labstreaminglayer.readthedocs.io/info/tools.html?utm_source=chatgpt.com) [Labstreaminglayer 1.13 documentation](https://labstreaminglayer.readthedocs.io/info/intro.html?utm_source=chatgpt.com)

This would allow you to replay the exact same experiment 50 times while developing 50 different transformations, without having to physically repeat the original experiment each time.

| Technology | Infrastructure responsibility |
|--------|--------|
| pylsl | Publishing and subscribing to sensor data |
| LabRecorder | Persistent raw data collection |
| XDF | Synchronized recording format |
| MNE-LSL | Replay and real-time Python processing |
| Timeflux | Configurable processing pipelines |
| PlotJuggler | Interactive visual exploration |
| MNE-Python | Scientific analysis |

[LabRecorder](https://github.com/labstreaminglayer/App-LabRecorder) captures multiple streams alongside their metadata and timing information. This is particularly valuable when collecting EEG, motion data and experimental markers simultaneously.  [GitHub](https://github.com/labstreaminglayer/App-LabRecorder?utm_source=chatgpt.com) [Labstreaminglayer 1.13 documentation](https://labstreaminglayer.readthedocs.io/info/time_synchronization.html?utm_source=chatgpt.com)

## 5. I would expand your definition of a delta

Your initial idea is to collect everything that is different between two recordings.

I would expand that into collecting differences across multiple mathematical representations of those recordings.

**Time-domain delta**

How does the voltage change?

Amplitude, peaks, waveform shape, duration and sudden changes.

**Frequency-domain delta**

Which oscillation frequencies become stronger or weaker?

Spectral power, dominant frequencies, bandwidth and frequency ratios.

**Time-frequency delta**

At what point in time does a particular frequency change?

Short-lived oscillations and changes that disappear when averaged across an entire recording.

**Inter-channel relationship delta**

How do relationships between sensors change?

Correlation, coherence, phase relationships and covariance between electrodes.

All four illustrations use synthetic data, not actual EEG measurements.

You could go much further, too\:

| Representation | Potential discovery |
|--------|--------|
| Statistical distribution | Changes in variability or unusual values |
| Entropy | Changes in signal irregularity or complexity |
| Autocorrelation | Repeating patterns within a channel |
| Phase space | Changes in underlying signal dynamics |
| Cross-frequency coupling | Relationships between different oscillation frequencies |
| Learned embeddings | Differences identified by pretrained EEG models |

That last entry also connects directly to your earlier interest in EEG foundation models. You could eventually have an EEG model operating as another independent processing branch, generating representations that you compare against your conventional mathematical transformations.

## 6. An important improvement to your experimental methodology

There is one assumption in your proposed methodology I would modify.

You are assuming that because you control the experimental condition, what you're looking for will be contained within the second recording.

That is a reasonable working hypothesis, but there are three different possibilities\:

- The neurological activity exists and your device captures it.
- The neurological activity exists but your device cannot adequately measure it.
- Your device captures a measurable difference, but that difference comes from muscle activity, movement, blinking or another unrelated source.

Additionally, your baseline itself is constantly changing.

I would therefore collect multiple baselines, rather than treat one recording as the definitive baseline.

## Repeated, interleaved experimental protocol

Baseline

Experimental condition

This introduces three extremely valuable comparisons.

| Comparison | Question answered |
|--------|--------|
| Baseline vs. baseline | How much natural variability exists? |
| Experiment vs. experiment | Which characteristics are reproducible? |
| Baseline vs. experiment | Which characteristics distinguish the conditions? |

You can then rank differences according to their magnitude, reproducibility and specificity to the experimental condition.

In effect, rather than just trying to discover everything that is different, you're discovering **everything that is consistently different beyond the differences you would normally expect.**

That is a much more powerful foundation for your eventual feature development.

I would still retain every raw recording, including recordings that contain artifacts. Tag questionable data rather than permanently discarding it. Then validate your discoveries against new recordings that you didn't use to discover the features.

## 7. Where Prometheus and Grafana could still fit

Given your infrastructure and observability background, I wouldn't abandon Prometheus and Grafana entirely.

I would separate scientific signal data from operational telemetry.

| Raw scientific data | Operational metrics |
|--------|--------|
| Individual EEG samples | Samples received per second |
| Waveform recordings | Dropped sample count |
| Frequency matrices | Signal quality |
| Experimental markers | Processing latency |
| Model embeddings | Inference latency |
| Transformation outputs | Pipeline resource usage |

Store the left column in scientific formats such as XDF or HDF5. Use Prometheus and Grafana for the right column.

You could also publish selected derived EEG metrics to Grafana for longer-term monitoring. I just wouldn't make Prometheus responsible for preserving your original high-frequency scientific data.

## 8. Where I would start

After looking more closely at the current capabilities of these projects, **PlotJuggler 4 is the first application I would actually install.**

Its current documentation specifically describes capabilities that align with your requirements\:

- Comparing multiple recorded runs.
- Aligning timelines and overlaying signals.
- Creating derived signals using custom Python or Lua transformations.
- Performing FFTs and filtering.
- Receiving data through Lab Streaming Layer.
- Saving reusable experimental layouts and transformations.
- Supporting agent-driven data exploration through Codex and Claude Code integrations.  [GitHub](https://github.com/plotjuggler/plotjuggler?utm_source=chatgpt.com) [PlotJuggler](https://plotjuggler.com/tutorials/?utm_source=chatgpt.com)

You can even try it in your browser.

**PlotJuggler 4**

Open-source interactive signal exploration

[Website](https://plotjuggler.com/) · [GitHub](https://github.com/plotjuggler/plotjuggler) · [Tutorials](https://plotjuggler.com/tutorials/)

My suggested implementation order would be\:

| Phase | Technology | Objective |
|--------|--------|--------|
| 1 | MUSE SDK + LSL | Establish reusable data acquisition |
| 2 | LabRecorder | Preserve every original recording |
| 3 | PlotJuggler | Experiment visually without extensive development |
| 4 | MNE + SciPy + Jupyter | Develop and validate mathematical transformations |
| 5 | Timeflux | Automate and parallelize successful transformations |
| 6 | HoloViz Panel | Build a dedicated research workspace if necessary |
| 7 | EEG foundation models | Explore learned representations and feature discovery |

I haven't verified direct compatibility between your specific MUSE Athena SDK and these tools. You may need to write a small Python adapter to publish its streams through LSL. The exact capabilities of the available sensors and SDK will also determine which data you can preserve.

But the larger architectural direction is solid.

**I would avoid building your own EEG research application just yet.** You are still discovering what functionality it needs to have. PlotJuggler, LSL and MNE could together provide an environment in which you discover those requirements organically, while simultaneously producing a reusable collection of scientific data and experimental transformations.

That way, when you eventually develop your own product, its features will be informed by discoveries you've actually made rather than assumptions about what EEG analysis should look like.

![Visualizing brain wave data in real time | Naxon](https://images.openai.com/static-rsc-4/kgjwxmB_uB9DzOnX3YHvQtWfYTUPxU84WYI7JBRaXUY2pr7sYHFvHEAXs4UiN---AtEIDkB4LuBYbTSO9hBh6P-RHbRn0hJrFIHVGHGQfJdezfcCTdP9nZ99Wt6Fj8u6Gi090EWDNEwKTaNzzRN71lL5eehrEu8oOWQB8QfmIR_Smqyxs37Az_cHWwXJ5FEG?purpose=fullsize)

![Frontiers | Bonsai: an event-based framework for processing and controlling data streams](https://images.openai.com/static-rsc-4/FEHjqvtBOp4HecsW2jr8ntYYoQPDuBuN_rzLuapmYG33G7-YSECJc-SB1rjOsLtvI_7XfGDRVSBVUoLzTEhkRGMPVj4mOqrVRlT2pMN4v2lW9_YyL-Hi9wT5hH0krKNt1-3podn2Ymj2ssyJsfUeQTuLkVrwvnEPEULL9ESDKQvQMZ-VNbfrcKIyDKtAd56Q?purpose=fullsize)

![Frequency and time-frequency sensor analysis — MNE 1.7.1 documentation](https://images.openai.com/static-rsc-4/s2aJqsHy1gfcl65KgUhlg1xWtP4ipOgAIq0JsxVQ1IzF0dNB474eQUiOLOKb4DGAIFNYgqNXq78Nnx1IZW0_dARMIqd-swyPniuPCaDJHpC7vQI-RlDaPbSbaeyiZFxK10aMyc9LeQ-zj8YVQgso8tPRe82iz5iFRYdoW05XM2HnBpmt_Op8cbZjUAzF3IOA?purpose=fullsize)

![PlotJuggler 01: the basics](https://images.openai.com/static-rsc-4/CZEhJJiHDKd3XVVtRn7tMNIHPvfveccPSnjXJ_2hEqko9WkjrTsHebg0p8oXypESCUg4WRNAK0HFLIgJ0bML39c7kK_Twd-YcHS3r2n3Kwvkt1UJf3c8cKS7vS0I2E_srSOQARmbR1k0jUCdiDTTxxTYRiAC2fWHxBlnjxF_4Z5cas7b4fdy6asDDVTGp94a?purpose=fullsize)

![Multichannel Timeseries — Examples 0.1.0 documentation](https://images.openai.com/static-rsc-4/nJWcwW1THYfwFDW5OyStkJ0kLBBHdgoJ7rug2DbLGkia6Y5BSqGgiDI_gObBjpMUTKELEwW7w4tuMv35TZBayGjpz1NHQohOV7Kc-wrlMg97h8mDVJxxdX3XVchcCcoqnttkmJ-Y3WNNeaoEnbAWERS-kXyqE2EsiYWl1Q_aLMG_UKTX6rO4ssPOUvGTaRY4?purpose=fullsize)

![OpenViBE: An Open-Source Software Platform to Easily Design, Test and Use Brain-Computer Interfaces – Potioc](https://images.openai.com/static-rsc-4/EiR8In-SXH4LD48zD_9LO-gpRt3xo_BQXjxAq0BaP_gjGdVSNA7NRBCs19lg2hYW3OgkfNjt4Y_dd0vv6Xyf2iZ_Kk0vjl1sM-u_Jj3Xmndad_-JLflbLaN_Ypd12yY-mC4E5QnO491cM_uzV-OFwWeVIag7tx5wnFm3GpvT4cSWG-ZpWanLSoD7sjQ1eF-E?purpose=fullsize)

![Install plotjuggler on Ubuntu using the Snap Store | Snapcraft](https://images.openai.com/static-rsc-4/7B7cbLJGIS6TJYNWChNLiYmJvQzFgZj84XeMmv0nRv8-4qwNHIlCu4HUYLEeVeRryf9_7fUH9sPr3Rd4rr14JbHiuqGtVNY_B6koU8pJ-jvVreQK6ruAnCSweDbDljg69DvxBkruskcJKv6oMOKELAHcDfx1gOpm4ZcjLo0f3LXG8NU3_zk7QrZzUS9D8xmN?purpose=fullsize)

---

# you asked

message time: 2026-11-30 04:07:57

Well please don’t just agree with me. I want you to push back on this following assumption that I’m making. But I’m already getting the EEG data, and that’s what I’m understanding you mean by a traditional ED analysis. Which would be like your basic off-the-shelf EEG analysis which from what I’ve seen is typically analyzing whether or not you’re calm or maybe you blinked your eyes or you know your sleep states. But I feel like that’s kind of as far as people take these EEG data when you talk about typical analysis. And I am trying to do further exploratory expanding what else we can understand from EEG data. So that being said, that’s what I’m trying to do where I’m trying to go and that’s why I described like essentially a sandbox or exploratory lab type of need and a tool that maybe could help me do the exploratory work that is maybe suited for that. Because the option to not using something that’s designed for that, to me is that I would be writing that myself or I would be using like things like psychic or other you know maybe math libraries to do that, but that’s it to me that I’m basically designing from the ground up that visually visualization Friend and I’m then doing the same exploratory scratch experiments with figuring out how to get that delta and how to collect all of that data from the delta, and I’d be doing that in code then, rather than maybe using a tool or ecosystem that is meant to do that or to assist with that exploration without having to add on the overhead of designing that UI in the front end or having to codify different ways that I might want to collect and analyze those runs, you see what I’m saying

---

# chatgpt response

Yes, and I want to correct something about my previous answer: I drew too sharp a distinction between traditional EEG analysis and what you're attempting to do.

There are actually three different worlds of EEG analysis, and I think you've primarily been exposed to the first.

| Category | Purpose | Examples |
|--------|--------|--------|
| Consumer EEG analysis | Interpret signals using predetermined features | Calmness, attention, sleep stages, blinking |
| Clinical EEG analysis | Identify medically relevant neurological activity | Seizures, abnormal electrical activity, sleep disorders |
| Exploratory EEG research | Discover previously unidentified patterns, relationships and representations | Cognitive processes, neural dynamics, novel biomarkers, brain-computer interfaces |

The third category is considerably more sophisticated than what you've described seeing in consumer applications. Researchers have been exploring EEG in this manner for decades.

**Where I would push back on your assumption is that the limitations you've encountered are largely limitations of consumer EEG software, not necessarily limitations of existing EEG research methods.**

However, I think you've identified a legitimate tooling problem. Many scientific libraries provide the mathematical capabilities to perform exploratory research without necessarily providing a convenient, interactive environment in which to conduct that exploration.

That distinction is important because it changes which software I would recommend to you.

## 1. You're looking for an exploratory workbench, not another processing framework

I now understand your requirements as being closer to what a data scientist might want from an interactive research environment, but specialized for multidimensional, streaming signal data.

You don't necessarily want to write Python every time you ask a new question of your data.

For instance, you might want to\:

- Select two recordings and establish their relationship as baseline and experimental condition.
- Create several independent representations of their differences.
- Interactively manipulate transformation parameters.
- Overlay, align, stretch, normalize or decompose signals.
- Select interesting regions of a visualization and investigate them further.
- Branch an existing experiment without losing the original.
- Save the transformation chain, resulting data and observations.
- Substitute a live stream for a previously recorded experiment.

You want the **unit of interaction to be an experiment**, rather than a Python program.

That is a much more specific requirement than simply supporting EEG analysis.

## 2. The tool I overlooked: Brainstorm

Of the tools I've investigated, this one deserves considerably more attention given your clarification.

[Brainstorm](https://neuroimage.usc.edu/brainstorm/) is an open-source scientific research application specifically designed for exploring brain recordings without requiring researchers to write code for every analysis.

Despite being developed using MATLAB, it does not require a MATLAB license and can run independently on Windows, macOS and Linux.  [Brainstorm](https://neuroimage.usc.edu/brainstorm/?utm_source=chatgpt.com)

What's particularly relevant to you is that Brainstorm already has a processing interface that accepts two independent sets of recordings, **Files A and Files B**, and allows you to apply mathematical operations between those sets.

It supports comparing experimental conditions, individual trials, groups of trials and different representations of recordings.  [Brainstorm](https://neuroimage.usc.edu/brainstorm/Tutorials/Workflows?utm_source=chatgpt.com)

Conceptual representation of Brainstorm's workflow

Brainstorm also allows researchers to save processing pipelines, reuse them and export them as MATLAB scripts. You can extend the available processing operations through plugins.  [Wiley Online Library](https://onlinelibrary.wiley.com/doi/10.1155/2011/879716?utm_source=chatgpt.com) [Wiley Online Library](https://onlinelibrary.wiley.com/doi/full/10.1155/2011/879716?utm_source=chatgpt.com)

I would specifically look at these three tutorials\:

| Tutorial | Relevance to your project |
|--------|--------|
| [Difference analysis](https://neuroimage.usc.edu/brainstorm/Tutorials/Difference) | Directly addresses your delta concept |
| [Time-frequency analysis](https://neuroimage.usc.edu/brainstorm/Tutorials/TimeFrequency) | Exploring differences beyond raw waveforms |
| [Experimental workflows](https://neuroimage.usc.edu/brainstorm/Tutorials/Workflows) | Comparing experimental conditions using reusable processes |

Brainstorm is predominantly suited to recorded data analysis. I wouldn't assume it will satisfy your live experimental requirements.

## 3. Bonsai — the other side of what you're describing
[Bonsai](https://bonsai-rx.org/) approaches the problem from a different direction.

Rather than being a library of predefined EEG interpretations, it provides a visual programming environment for assembling experiments that process streams of data.

You can construct processing pipelines visually, branch them, inspect intermediate results, and compose real-time visualizations with interactive controls.  [Bonsai.Gui](https://bonsai-rx.org/gui/?utm_source=chatgpt.com) [Bonsai](https://bonsai-rx.org/?utm_source=chatgpt.com)

Example of a visual experimental workflow you could assemble

You still have to design the processing logic, but you don't have to design the application that executes and visualizes that logic.

That is a substantial difference in development overhead.

## 4. Reassessing the tools according to your actual requirements

I'd change my earlier rankings. MNE and Timeflux are valuable technologies, but neither eliminates as much of the development overhead as you're looking to eliminate.

| Tool | Primary strength | Coding overhead | Live exploration |
|--------|--------|--------|--------|
| **Brainstorm** | Scientific EEG experimentation | Low | Limited |
| **Bonsai** | Visual experimental pipelines | Low–medium | Excellent |
| **PlotJuggler** | Interactive signal manipulation | Low–medium | Excellent |
| **EEGLAB** | Exploratory EEG research | Low–medium | Limited |
| **OpenViBE** | Real-time EEG processing experiments | Low–medium | Excellent |
| Timeflux | Custom streaming pipelines | Medium | Excellent |
| MNE-Python | Custom scientific analysis | High | Available through extensions |
| HoloViz | Custom visualization development | High | Supported |

These are qualitative assessments, not results of hands-on comparative testing.

## 5. Where I would challenge your delta methodology further

There's another assumption worth challenging: that there is a comprehensive delta which you can collect and subsequently investigate.

There isn't necessarily one. There are potentially unlimited ways to characterize the differences between two signals.

Consider two waves with identical frequencies and amplitudes but different phases.

Depending on your mathematical perspective, these signals are either substantially different or identical in frequency and power.

Neither interpretation is wrong.

This means that your exploratory environment should ideally treat the delta as a **family of mathematical comparisons**, rather than a single collection of differences.

| Comparison | Difference in the illustration |
|--------|--------|
| Amplitude | None |
| Frequency | None |
| Spectral power | None |
| Phase | 180° |
| Instantaneous voltage | Large |
| Waveform shape after alignment | None |

This is precisely why I think having an exploratory workbench matters for your research. You may discover something by changing how you represent the data, without collecting any additional sensor data.

## 6. Another research area particularly relevant to your intentions

I would encourage you to investigate these four disciplines alongside EEG research.

**Exploratory data analysis (EDA)**

Approaches to discovering structure in data before establishing formal hypotheses.

**Blind source separation (BSS)**

Attempting to separate underlying signal-generating processes from mixed sensor measurements without fully knowing what those processes are.

**Unsupervised feature learning**

Discovering useful representations of signals without having to define the characteristics you're looking for beforehand.

**Dynamical systems analysis**

Exploring how the state of a system evolves over time, rather than simply measuring individual signal characteristics.

The last two are particularly interesting when combined with your interest in EEG foundation models.

You may eventually discover that your most informative experimental difference isn't recognizable in an ordinary waveform at all. It might become recognizable only when represented in a higher-dimensional mathematical space.

## 7. What I would actually do in your position

I would install three applications before developing anything beyond your existing ingestion functionality.

**Brainstorm**

Discover what mature scientific EEG exploration environments already provide.

[Download](https://neuroimage.usc.edu/brainstorm/Download)

---

**Bonsai**

Experiment with live, parallel, configurable processing pipelines.

[Download](https://bonsai-rx.org/)

---

**PlotJuggler**

Freely manipulate, overlay and compare arbitrary signal data.

[GitHub](https://github.com/facontidavide/PlotJuggler)

Import the same baseline and experimental recordings into each application. See how differently each enables you to explore the same data.

I haven't verified their direct compatibility with your existing MUSE ingestion implementation, nor have I found a single application that definitively satisfies all your requirements without extensions.

However, I would reserve writing Python for mathematical operations that these environments don't already provide.

**Your development effort should be directed toward discovering what the EEG data can tell you, rather than building the infrastructure necessary to ask it questions.** That is the distinction I now understand you're trying to make.

![Screenshots - Brainstorm](https://images.openai.com/static-rsc-4/JZJehpxYHHc0QBjqOeFWWAZRTp-F0zJVlR8a9jikrPAU_6v1ETAh5v-0uKIUHZdPsljGK8SYNsrH_Tqx1AjNNpNuuJkZaICOjOda7Po2sD3_NxsrUB8ZyI7X5rbxUio0H1RapJnClLJAlwGakFvr8lx6mjwoy4WqLaEIS4yH2BCjfViSupANpEGQ_7Fq5uz7?purpose=fullsize)

![Frontiers | MEG/EEG Group Analysis With Brainstorm](https://images.openai.com/static-rsc-4/6PXsPhERwzffQGG-8PchQcf2W91LGpQCduiDslJRflLKqioQ06gIULJnOIdGaRiH8JIrSy1QzQQdjjw3hT0sbNlha_D77exjblYjVo0ZQ_B6gUIxAOwoahagwOc1KLx2I2XxKH3u6KuFu32O1uGGMIlYFS5KrXzGJFDEYMl9NTRdz7wpKMQGfXfuFFFpSoVa?purpose=fullsize)

![Tutorials/DeviationMaps - Brainstorm](https://images.openai.com/static-rsc-4/izcuV3zXeLppjmUPCEcAYwocqbBVPDFhRkzmZzmfQPS28QLTqSupO67z_Sisg9seYo2B9nSpgz5JUk-f_KpHK5jHKC2hY9rJbN6WhlueWEaQkWI1rs0HREm1cPdJy08fpDX_Pwu0O5o6Z0wb-m7vuq67q_LffpIXuVTymSdKsZixLsQGIzTqL6uzLWUv1xys?purpose=fullsize)

![ONIX — Open Ephys](https://images.openai.com/static-rsc-4/EsOUFQs6vYAJQv460SoRTs4VoNSrm02Rd9bf4M_MregQ-LwC2C6A0J-B4wIhmesPMVMSin4b0NgxLMz69ysMnd6-T5oVySr7ADybohNlfUxQ-f3TSZLSLf0SNEpinhxnclobXwQPU8tlaIYWd6PlwxQv44uTpxn-hpFio2sJQOegEzDCqUIrAUMyZZGhYC3g?purpose=fullsize)

![Making research accessible with an intuitive visual programming language | Sainsbury Wellcome Centre](https://images.openai.com/static-rsc-4/Qqbm59Xap-N2dM5eTxIyzwtduUh3IqnURlkP-HTgRXU8ocinLrJ2qCUs9cXGxNE57jkRTuNrSrsQvyAjImYEVtxj232-1iK_ix8YcOvG82d4sAXoKxK-kqFJ65v8Mx_2MM5dZiKHF6_304NV_ZWtpjWaGtgjRrI6xq9Z8lUoNDUoa2-_T-4Xx8QFpRg7iOmc?purpose=fullsize)

![Frontiers | Bonsai: an event-based framework for processing and controlling data streams](https://images.openai.com/static-rsc-4/CfZIF6u9tKZ_cid_uWIxl8i1KCbrqR9v1BUrLdB5t8QIboJpzgJxNF_p8o2lDFDDq1otf6bxBeZlEUQMViLBePf82WJiL4njicryONs0FplajezX4sSwzNHNIHDyuGmfIH93A53O5qeI6ehpakALE3ZQplUn7vSFdaQvzVBl4H68YE9VbDcMA7Wb0RlBbwKj?purpose=fullsize)

![EEG analysis and cortical source reconstruction via brainstorm toolbox 2026 | DIPARTIMENTO DI PSICOLOGIA GENERALE | Università di Padova](https://images.openai.com/static-rsc-4/yVZgRYkD_cYSwO1xTJeGq1Qf0e1EtYkBo4W_m4MYWYuiXJxsZM_WOYcDhTdzjTw4CNy3pLllMMVpgHeeklN4TYvETIeP_C0ymnY9HJItUPcGryIQokt05xcaEtS6tuIzR5AurRJKKRkTS6iM0j2YK1TN_s_o7wDQ3EkayBSmZ_I4BT2L6G9J5evd7BZPJEf5?purpose=fullsize)

![Frontiers | Bonsai: an event-based framework for processing and controlling data streams](https://images.openai.com/static-rsc-4/FEHjqvtBOp4HecsW2jr8ntYYoQPDuBuN_rzLuapmYG33G7-YSECJc-SB1rjOsLtvI_7XfGDRVSBVUoLzTEhkRGMPVj4mOqrVRlT2pMN4v2lW9_YyL-Hi9wT5hH0krKNt1-3podn2Ymj2ssyJsfUeQTuLkVrwvnEPEULL9ESDKQvQMZ-VNbfrcKIyDKtAd56Q?purpose=fullsize)

![PlotJuggler 01: the basics](https://images.openai.com/static-rsc-4/CZEhJJiHDKd3XVVtRn7tMNIHPvfveccPSnjXJ_2hEqko9WkjrTsHebg0p8oXypESCUg4WRNAK0HFLIgJ0bML39c7kK_Twd-YcHS3r2n3Kwvkt1UJf3c8cKS7vS0I2E_srSOQARmbR1k0jUCdiDTTxxTYRiAC2fWHxBlnjxF_4Z5cas7b4fdy6asDDVTGp94a?purpose=fullsize)

---
Powered by [AI Exporter](https://saveai.net)