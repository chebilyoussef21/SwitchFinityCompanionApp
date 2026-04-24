#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <SPI.h>
#include <Adafruit_MCP23X17.h>

// ================= WIFI / MQTT =================
#define WIFI_SSID "ID_ENGE_IOT_WLAN"
#define WIFI_PASS "xRbIDC2024!"
#define MQTT_HOST "10.5.3.40"
#define MQTT_PORT 1883
#define AUTH_REQUIRED false
#define MQTT_USER "ha"
#define MQTT_PASS "YOUR_PASSWORD"


// // #define WIFI_SSID "FBI-Panel-Van"
// // #define WIFI_PASS "12345678"
// // #define MQTT_HOST "192.168.1.208"

enum ModType { EMPTY, BUTTON, POT, TOGGLE, UNKNOWN };

const char* typeName(ModType t);
ModType classify_id_mv(int mv);
void publish_config(int slot, ModType t);
void publish_grid_dimensions_config();
void publish_grid_dimensions_state();
void publish_slot_meta_config(int slot);
void publish_slot_meta_state(int slot, const char* status, ModType t);

WiFiClient net;
PubSubClient mqtt(net);

// ================= GRID DIMENSIONS =================
static const int GRID_ROWS = 4;
static const int GRID_COLS = 4;
static const int SLOT_COUNT = GRID_ROWS * GRID_COLS;

// ================= UART =================
static const int UART_RX = 25;
static const int UART_TX = 24;

// ================= I2C (MCP23017) =================
static const int I2C_SDA = 6;
static const int I2C_SCL = 7;

static const uint8_t MCP23017_ADDR_0 = 0x22;
static const uint8_t MCP23017_ADDR_1 = 0x23;

Adafruit_MCP23X17 mcpTop;
Adafruit_MCP23X17 mcpBottom;

// ================= SPI (MCP3208) =================
static const int SPI_SCK  = 2;
static const int SPI_MOSI = 10;
static const int SPI_MISO = 11;

static const int MCP3208_CS[4] = {20, 21, 22, 23};
static const int VREF_MV = 3300;

// ================= Module Types =================
const char* typeName(ModType t) {
  switch (t) {
    case POT:    return "Potentiometer";
    case BUTTON: return "Button";
    case TOGGLE: return "Toggle Switch";
    case EMPTY:  return "Empty";
    default:     return "Unknown";
  }
}

// ================= ID thresholds (mV) =================
const int BTN_MAX   = 300;
const int POT_MIN   = 300;
const int POT_MAX   = 900;
const int TOG_MIN   = 880;
const int TOG_MAX   = 1200;
const int EMPTY_MIN = 3000;

ModType classify_id_mv(int mv) {
  if (mv < BTN_MAX) return BUTTON;
  if (mv >= POT_MIN && mv <= POT_MAX) return POT;
  if (mv >= TOG_MIN && mv <= TOG_MAX) return TOGGLE;
  if (mv > EMPTY_MIN) return EMPTY;
  return UNKNOWN;
}

int pctFrommV(int mv) {
  if (mv < 0) mv = 0;
  if (mv > VREF_MV) mv = VREF_MV;
  return (mv * 100 + (VREF_MV / 2)) / VREF_MV;
}

// ================= Slot State =================
struct Slot {
  bool present = false;
  ModType type = EMPTY;
  int lastPct = -1;
  bool lastOn = false;
  String objId;
  String comp;
} slots[SLOT_COUNT];

// ================= Slot helpers =================
inline int slotRow(int s) { return s / GRID_COLS; }
inline int slotCol(int s) { return s % GRID_COLS; }

// ================= MCP3208 read =================
uint16_t mcp3208_read_raw(int chipIndex, int channel) {
  if (chipIndex < 0 || chipIndex > 3) return 0;
  if (channel < 0 || channel > 7) return 0;

  int cs = MCP3208_CS[chipIndex];

  uint8_t b1 = 0x06 | (channel >> 2);
  uint8_t b2 = (channel & 0x03) << 6;

  digitalWrite(cs, LOW);
  SPI.transfer(b1);
  uint8_t r2 = SPI.transfer(b2);
  uint8_t r3 = SPI.transfer(0x00);
  digitalWrite(cs, HIGH);

  return ((r2 & 0x0F) << 8) | r3;
}

int mcp3208_read_mV(int chipIndex, int channel) {
  uint16_t raw = mcp3208_read_raw(chipIndex, channel);
  return (int)((raw * (uint32_t)VREF_MV + 2047) / 4095);
}

// column = chip, row = channel offset
int read_sigA_mV_for_slot(int slot) {
  int r = slotRow(slot), c = slotCol(slot);
  return mcp3208_read_mV(r, c);       // CH0..3 = SIGA
}

int read_id_mV_for_slot(int slot) {
  int r = slotRow(slot), c = slotCol(slot);
  return mcp3208_read_mV(r, c + 4);   // CH4..7 = ID
}

// ================= MCP23017 read =================
int localIndex(int row, int col) {
  return row * GRID_COLS + col;
}

bool read_det_present(int slot) {
  int r = slotRow(slot), c = slotCol(slot);
  if (r < 2) {
    int idx = localIndex(r, c);
    return (mcpTop.digitalRead(8 + idx) == LOW);
  } else {
    int idx = localIndex(r - 2, c);
    return (mcpBottom.digitalRead(8 + idx) == LOW);
  }
}

bool read_sigB_on(int slot) {
  int r = slotRow(slot), c = slotCol(slot);
  if (r < 2) {
    int idx = localIndex(r, c);
    return (mcpTop.digitalRead(idx) == LOW);
  } else {
    int idx = localIndex(r - 2, c);
    return (mcpBottom.digitalRead(idx) == LOW);
  }
}

String slotLabel(int idx) {
  String content;
  if (!slots[idx].present) content = "No device";
  else {
    switch (slots[idx].type) {
      case POT:    content = "Pot " + String(slots[idx].lastPct) + "%"; break;
      case BUTTON: content = String("Button ") + (slots[idx].lastOn ? "ON" : "OFF"); break;
      case TOGGLE: content = String("Toggle ") + (slots[idx].lastOn ? "ON" : "OFF"); break;
      case UNKNOWN: content = "Unknown"; break;
      default: content = "Empty"; break;
    }
  }
  return "S" + String(idx) + ":" + content;
}


// ================= MQTT topics =================
String baseTopicFor(int slot)      { return "switchfinity/base01/slot" + String(slot); }
String availTopicFor(int slot)     { return baseTopicFor(slot) + "/availability"; }
String stateTopicFor(int slot)     { return baseTopicFor(slot) + "/state"; }
String metaTopicFor(int slot)      { return baseTopicFor(slot) + "/meta"; }

String gridStateTopic()            { return "switchfinity/base01/grid/state"; }
String gridConfigTopic()           { return "homeassistant/sensor/switchfinity_base01_grid/config"; }

String slotMetaStateTopic(int slot){ return baseTopicFor(slot) + "/meta_state"; }
String slotMetaConfigTopic(int slot){ return "homeassistant/sensor/switchfinity_slot" + String(slot) + "_meta/config"; }

void remove_discovery_configs(const String& obj) {
  String t1 = "homeassistant/sensor/" + obj + "/config";
  String t2 = "homeassistant/binary_sensor/" + obj + "/config";
  mqtt.publish(t1.c_str(), "", true);
  mqtt.publish(t2.c_str(), "", true);
}

// ================= GRID MQTT =================
void publish_grid_dimensions_config() {
  String payload = String("{") +
    "\"name\":\"SwitchFinity Grid\"," +
    "\"uniq_id\":\"switchfinity_base01_grid\"," +
    "\"state_topic\":\"" + gridStateTopic() + "\"," +
    "\"value_template\":\"{{ value_json.slots }}\"," +
    "\"json_attributes_topic\":\"" + gridStateTopic() + "\"," +
    "\"icon\":\"mdi:grid\"," +
    "\"device\":{\"identifiers\":[\"switchfinity_base01\"],\"name\":\"Switch Finity Base 01\",\"manufacturer\":\"Switch Finity\",\"model\":\"GridSwitch v1\"}" +
    "}";

  mqtt.publish(gridConfigTopic().c_str(), payload.c_str(), true);
}

void publish_grid_dimensions_state() {
  String payload = String("{") +
    "\"rows\":" + String(GRID_ROWS) + "," +
    "\"cols\":" + String(GRID_COLS) + "," +
    "\"slots\":" + String(SLOT_COUNT) +
    "}";

  mqtt.publish(gridStateTopic().c_str(), payload.c_str(), true);
}

// ================= SLOT META MQTT =================
void publish_slot_meta_config(int slot) {
  String obj = "switchfinity_slot" + String(slot) + "_meta";
  String name = "Slot " + String(slot) + " Metadata";

  String payload = String("{") +
    "\"name\":\"" + name + "\"," +
    "\"uniq_id\":\"" + obj + "\"," +
    "\"state_topic\":\"" + slotMetaStateTopic(slot) + "\"," +
    "\"value_template\":\"{{ value_json.status }}\"," +
    "\"json_attributes_topic\":\"" + slotMetaStateTopic(slot) + "\"," +
    "\"icon\":\"mdi:puzzle-outline\"," +
    "\"device\":{\"identifiers\":[\"switchfinity_base01\"],\"name\":\"Switch Finity Base 01\",\"manufacturer\":\"Switch Finity\",\"model\":\"GridSwitch v1\"}" +
    "}";

  mqtt.publish(slotMetaConfigTopic(slot).c_str(), payload.c_str(), true);
}

void publish_slot_meta_state(int slot, const char* status, ModType t) {
  String payload = String("{") +
    "\"slot\":" + String(slot) + "," +
    "\"row\":" + String(slotRow(slot)) + "," +
    "\"col\":" + String(slotCol(slot)) + "," +
    "\"status\":\"" + String(status) + "\"," +
    "\"module_type\":\"" + String(typeName(t)) + "\"" +
    "}";

  mqtt.publish(slotMetaStateTopic(slot).c_str(), payload.c_str(), true);
}

void publish_config(int slot, ModType t) {
  String name = String(typeName(t)) + " (Slot " + String(slot) + ")";
  String obj  = "switchfinity_slot" + String(slot) + "_" +
                (t==POT ? "pot" : t==BUTTON ? "button" : t==TOGGLE ? "toggle" : "unknown");
  slots[slot].objId = obj;

  remove_discovery_configs(obj);

  String cfgTopic, payload;

  if (t == POT) {
    cfgTopic = "homeassistant/sensor/" + obj + "/config";
    payload  = String("{") +
      "\"name\":\"" + name + "\"," +
      "\"uniq_id\":\"" + obj + "\"," +
      "\"state_topic\":\"" + stateTopicFor(slot) + "\"," +
      "\"unit_of_measurement\":\"%\"," +
      "\"availability_topic\":\"" + availTopicFor(slot) + "\"," +
      "\"icon\":\"mdi:knob\"," +
      "\"device\":{\"identifiers\":[\"switchfinity_base01\"],\"name\":\"Switch Finity Base 01\",\"manufacturer\":\"Switch Finity\",\"model\":\"GridSwitch v1\"}" +
      "}";
    slots[slot].comp = "sensor";
  } else if (t == BUTTON || t == TOGGLE) {
    cfgTopic = "homeassistant/binary_sensor/" + obj + "/config";
    payload  = String("{") +
      "\"name\":\"" + name + "\"," +
      "\"uniq_id\":\"" + obj + "\"," +
      "\"state_topic\":\"" + stateTopicFor(slot) + "\"," +
      "\"payload_on\":\"ON\",\"payload_off\":\"OFF\"," +
      "\"availability_topic\":\"" + availTopicFor(slot) + "\"," +
      "\"device\":{\"identifiers\":[\"switchfinity_base01\"],\"name\":\"Switch Finity Base 01\",\"manufacturer\":\"Switch Finity\",\"model\":\"GridSwitch v1\"}" +
      "}";
    slots[slot].comp = "binary_sensor";
  } else {
    slots[slot].comp = "";
    return;
  }

  mqtt.publish(cfgTopic.c_str(), payload.c_str(), true);
  mqtt.publish(availTopicFor(slot).c_str(), "online", true);
}

void publish_state_pct(int slot, int pct) {
  char buf[8];
  snprintf(buf, sizeof(buf), "%d", pct);
  mqtt.publish(stateTopicFor(slot).c_str(), buf, true);
}

void publish_state_onoff(int slot, bool on) {
  mqtt.publish(stateTopicFor(slot).c_str(), on ? "ON" : "OFF", true);
}

void publish_state_unknown(int slot) {
  mqtt.publish(stateTopicFor(slot).c_str(), "UNKNOWN", true);
}

void publish_offline(int slot) {
  mqtt.publish(availTopicFor(slot).c_str(), "offline", true);
}

// ================= WiFi/MQTT keepalive =================
unsigned long lastWifiAttempt = 0;
unsigned long lastMqttAttempt = 0;
bool mqttWasConnected = false;

const unsigned long WIFI_RETRY_INTERVAL = 5000;
const unsigned long WIFI_CONNECT_TIMEOUT = 10000;
const unsigned long MQTT_RETRY_INTERVAL = 5000;

void publish_all_static_config() {
  publish_grid_dimensions_config();
  publish_grid_dimensions_state();

  for (int s = 0; s < SLOT_COUNT; s++) {
    publish_slot_meta_config(s);
    publish_slot_meta_state(s, "disconnected", UNKNOWN);
  }
}

void ensure_wifi_mqtt() {
  unsigned long now = millis();

  if (WiFi.status() != WL_CONNECTED) {
    mqttWasConnected = false;

    if (now - lastWifiAttempt > WIFI_RETRY_INTERVAL) {
      lastWifiAttempt = now;
      WiFi.begin(WIFI_SSID, WIFI_PASS);
      Serial.println("Trying WiFi...");

      unsigned long start = millis();
      while (WiFi.status() != WL_CONNECTED && millis() - start < WIFI_CONNECT_TIMEOUT) {
        delay(200);
      }

      if (WiFi.status() == WL_CONNECTED) Serial.println("WiFi connected");
      else Serial.println("WiFi connect timeout, continuing offline");
    }
    return;
  }

  mqtt.setServer(MQTT_HOST, MQTT_PORT);

  if (!mqtt.connected()) {
    if (now - lastMqttAttempt > MQTT_RETRY_INTERVAL) {
      lastMqttAttempt = now;
      Serial.println("Trying MQTT...");

      bool ok;
      if (MQTT_USER[0] && AUTH_REQUIRED) ok = mqtt.connect("switchfinity_base01", MQTT_USER, MQTT_PASS);
      else ok = mqtt.connect("switchfinity_base01");

      if (ok) {
        Serial.println("MQTT connected");
        publish_all_static_config();
        mqttWasConnected = true;
      } else {
        Serial.println("MQTT failed, will retry later");
      }
    }
  }
}

// ================= Setup / Loop =================
void setup() {
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, UART_RX, UART_TX);

  Wire.begin(I2C_SDA, I2C_SCL);

  if (!mcpTop.begin_I2C(MCP23017_ADDR_0, &Wire)) Serial.println("ERROR: MCP23017 TOP (0x22) not found");
  if (!mcpBottom.begin_I2C(MCP23017_ADDR_1, &Wire)) Serial.println("ERROR: MCP23017 BOT (0x23) not found");

  for (int i = 0; i < 8; i++) {
    mcpTop.pinMode(i, INPUT_PULLUP);
    mcpTop.pinMode(8 + i, INPUT_PULLUP);
    mcpBottom.pinMode(i, INPUT_PULLUP);
    mcpBottom.pinMode(8 + i, INPUT_PULLUP);
  }

  SPI.begin(SPI_SCK, SPI_MISO, SPI_MOSI);
  for (int i = 0; i < GRID_COLS; i++) {
    pinMode(MCP3208_CS[i], OUTPUT);
    digitalWrite(MCP3208_CS[i], HIGH);
  }

  WiFi.mode(WIFI_STA);

  mqtt.setBufferSize(1024);
  mqtt.setKeepAlive(30);

  Serial.println("Setup Complete");
}

void loop() {
  ensure_wifi_mqtt();
  mqtt.loop();

  for (int s = 0; s < SLOT_COUNT; s++) {
    bool present = read_det_present(s);

    // inserted
    if (!slots[s].present && present) {
      delay(20);

      int id_mv = read_id_mV_for_slot(s);
      ModType t = classify_id_mv(id_mv);

      slots[s].type = t;
      slots[s].present = true;
      slots[s].lastPct = -1;
      slots[s].lastOn = false;

      publish_config(s, t);
      publish_slot_meta_state(s, "connected", t);
      mqtt.publish(availTopicFor(s).c_str(), "online", true);

      Serial.printf("Slot %d connected as %s (ID=%dmV)\n", s, typeName(t), id_mv);
    }

    // removed
    else if (slots[s].present && !present) {
      publish_state_unknown(s);                 // last known state is invalid now
      publish_offline(s);                      // HA marks entity unavailable
      publish_slot_meta_state(s, "disconnected", UNKNOWN);

      slots[s].present = false;
      slots[s].type = UNKNOWN;
      slots[s].lastPct = -1;
      slots[s].lastOn = false;

      Serial.printf("Slot %d REMOVED\n", s);
    }

    // live state
    if (slots[s].present) {
      if (slots[s].type == POT) {
        int mv = read_sigA_mV_for_slot(s);     // fixed: pots should read SIGA
        int pct = pctFrommV(mv);

        pct = 100 - pct; // CONVERTED BECAUSE OUR TUNER SHOULD GO FROM LEFT (0) TO RIGHT (100)

        if (pct != slots[s].lastPct) {
          slots[s].lastPct = pct;
          publish_state_pct(s, pct);
          Serial.println(pct);
          
          Serial.println(slotLabel(s));

        }
      }
      else if (slots[s].type == BUTTON || slots[s].type == TOGGLE) {
        bool on = read_sigB_on(s);

        if (on != slots[s].lastOn) {
          slots[s].lastOn = on;
          publish_state_onoff(s, on);
        }
      }
    }
  }

  delay(30);
}
