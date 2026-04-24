# SwitchFinity iOS Companion App

Native iOS app for controlling SwitchBox modules via Home Assistant.

## Features

- Live device status monitoring with 3-second polling
- 2-column grid display of connected SwitchBox devices
- Slot detail view showing module types and states
- QR code scanning for quick device pairing
- Browse and select from Home Assistant entities
- Settings panel for Pi configuration
- Secure credential storage using expo-secure-store

## Stack

- Expo SDK 51
- React Native with TypeScript
- React Navigation (Native Stack + Bottom Tabs)
- expo-camera for QR scanning
- expo-secure-store for credential storage
- axios for HTTP requests

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Xcode 15+ (for iOS simulator)

### Installation

```bash
cd /opt/switchfinity-app
npm install
```

### Running

```bash
# Start Expo dev server
npm start

# Open iOS simulator
npm run ios
```

### Configuration

The app requires a running Home Assistant instance with the SwitchBox integration:

1. Open Settings on the app
2. Enter Pi IP address and port (default 8123)
3. Tap "Test Connection"
4. Once connected, navigate to Devices

## Architecture

```
src/
├── App.tsx           # Main navigation setup
├── screens/
│   ├── GridScreen.tsx          # Device grid view
│   ├── SlotDetailScreen.tsx    # Slot detail modal
│   ├── PairScreen.tsx          # QR scan + entity browser
│   └── SettingsScreen.tsx      # Pi configuration
├── components/
│   └── DeviceCard.tsx          # Device status card
├── api/
│   └── client.ts               # SwitchBox API client
├── hooks/
│   ├── useApi.ts               # API context hook
│   └── useModules.ts           # Module polling hook
├── contexts/
│   └── APIContext.tsx          # API provider
├── types/
│   └── index.ts                # TypeScript definitions
└── theme/
    └── colors.ts               # Color palette
```

## API Integration

Connects to Pi's REST API at `http://{piIp}:8123`:

- `GET /api/switchbox/modules` - List devices and slots
- `GET /api/switchbox/pairings` - List pairings
- `POST /api/switchbox/pairings` - Create pairing
- `DELETE /api/switchbox/pairings/{device}/{slot}` - Delete pairing
- `GET /api/switchbox/entities` - Browse HA entities
- `GET /api/switchbox/automations` - List automations
- `POST /api/switchbox/automations` - Create automation
- `GET /api/smart_setup/r/{id}` - Resolve QR code
- `POST /api/smart_setup/act/call` - Execute action

## iOS Only

This app is configured for iOS only. No Android variant is available.

See `app.json` for Expo configuration with iOS-specific settings.
