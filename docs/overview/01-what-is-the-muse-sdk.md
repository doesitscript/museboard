# What is the Muse SDK & what is included?

Original source: <https://docs.google.com/document/d/1DwpsFm6zaIyHdU-I_5otbDYTuOe4LgDlNj4HM27iGHA/edit>

Download folder: <https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa>

Snapshot: 2026-11-21. Vendor wording is preserved.

Muse SDK provides a public API for interacting with Muse devices. It handles the Bluetooth connection and asynchronously manages that connection.

By linking with the Muse library, an application can gain access to signals from the sensors on the Muse headband (EEG, PPG, accelerometer, etc.) along with a few processed signals as identified in the SDK documentation. Also provided in the library are classes for saving and reading data in the .muse file format, simulating playback, and managing log messages.Included:

We have releases for iOS and Android at this time. In the future, we are looking to offer Windows, Unreal, and Unity releases as well.

Muse Library - [iOS & Android zip files](https://drive.google.com/drive/folders/1cWTdazxbumcvZBNprKL6ibW1OJCD32Nt?usp=share_link) that allow your app to gain access to signals from the sensors on the Muse headband (EEG, PPG, accelerometer etc.) along with a few processed signals as identified in the SDK documentation. However, the SDK does not provide access to the more advanced processed signals used by the Muse mobile app.

Muse Lab - Included with the SDK is a standalone desktop application called [MuseLab](https://drive.google.com/drive/folders/1cWTdazxbumcvZBNprKL6ibW1OJCD32Nt?usp=share_link) with which you can connect to, stream and visualize the data from a Muse headband.

Tutorials - for saving and reading data in the .muse file format, simulating playback, and managing log messages.

Resources - SDK documentation is available as a local HTML in the SDK download and a Muse Lab Guide pdf document is provided with the Muse Lab download.
