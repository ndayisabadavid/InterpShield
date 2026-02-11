
# InterpShield — Pro Desktop Captions

Desktop interpretation support tool with real-time Speechmatics and Google Cloud integration.

## Installation
1. `npm install`
2. `npm run dev` (Starts Electron)

## How to use Speechmatics (Fastest)
1. Go to **Settings**.
2. Select **Speechmatics**.
3. Use key: `ZFZSoh55DtD5t2f0dEhDcRPwNsdqgYiP` (provided for testing).
4. Run **Calibration Wizard**.

## Desktop Audio Setup
- **Windows**: Captures system audio automatically using WASAPI loopback.
- **macOS**: Requires a virtual audio driver like **BlackHole (2ch)**.
  1. Install BlackHole.
  2. Create a "Multi-Output Device" in Audio MIDI Setup.
  3. Include your Speakers and BlackHole.
  4. Select BlackHole as the input in InterpShield.

## Troubleshooting
- **No Audio**: Check the live meters in the Calibration Wizard. If the bar isn't moving, the OS is blocking audio or the source is incorrect.
- **Unauthorized**: Ensure your Google JSON path is valid and the file exists.
- **Disconnects**: Check your internet. Speechmatics requires a stable WebSocket connection.
