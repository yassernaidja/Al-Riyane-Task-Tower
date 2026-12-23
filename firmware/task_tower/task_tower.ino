#include <Adafruit_NeoPixel.h>
#include <ArduinoJson.h>
#include <DNSServer.h>
#include <HTTPClient.h>
#include <Preferences.h>
#include <WebServer.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

static const uint8_t STATUS_LED = 8;
static const uint8_t BOOT_BUTTON = 9;
static const uint8_t DEFAULT_PIN = 10;
static const uint8_t DEFAULT_BUTTON = 4;
static const uint16_t DEFAULT_LEDS = 16;
static const uint8_t DNS_PORT = 53;
static const char *AP_SSID = "Alriyane-Tower";
static const char *AP_PASS = "tower1234";

Preferences prefs;
WebServer server(80);
DNSServer dns;
WiFiClient plainClient;
WiFiClientSecure secureClient;
Adafruit_NeoPixel *strip = nullptr;

String wifiSsid;
String wifiPass;
String apiBase;
String apiToken;
uint8_t ledPin = DEFAULT_PIN;
uint8_t buttonPin = DEFAULT_BUTTON;
uint16_t ledCount = DEFAULT_LEDS;
uint8_t brightness = 48;
String deskMode = "tower";
String lightEffect = "solid";
String lightColor = "593580";
String lightColor2 = "ea3d60";
uint8_t lightSpeed = 5;
String lightPixels[120];
bool portalMode = false;
bool buttonDown = false;
unsigned long lastPoll = 0;
unsigned long lastBeat = 0;
unsigned long lastPress = 0;
String lastError = "";

void statusLed(bool on) {
  pinMode(STATUS_LED, OUTPUT);
  digitalWrite(STATUS_LED, on ? LOW : HIGH);
}

void ensureStrip() {
  if (strip) {
    delete strip;
    strip = nullptr;
  }
  strip = new Adafruit_NeoPixel(ledCount, ledPin, NEO_GRB + NEO_KHZ800);
  strip->begin();
  strip->setBrightness(brightness);
  strip->clear();
  strip->show();
}

uint32_t parseHex(const char *hex) {
  if (!hex) return 0;
  while (*hex == '#') hex++;
  uint32_t value = strtoul(hex, nullptr, 16);
  uint8_t r = (value >> 16) & 0xFF;
  uint8_t g = (value >> 8) & 0xFF;
  uint8_t b = value & 0xFF;
  return strip->Color(r, g, b);
}

void fillColor(uint32_t color) {
  if (!strip) return;
  for (uint16_t i = 0; i < ledCount; i++) strip->setPixelColor(i, color);
  strip->show();
}

void pulseIdle() {
  if (!strip) return;
  float wave = (sin(millis() / 700.0) + 1.0) * 0.5;
  uint8_t level = 8 + (uint8_t)(wave * 28);
  uint32_t color = strip->Color(level / 2, level / 4, level);
  fillColor(color);
}

uint32_t hexColor(const String &hex) {
  return parseHex(hex.c_str());
}

void rgbFromHex(const String &hex, uint8_t &r, uint8_t &g, uint8_t &b) {
  uint32_t value = strtoul(hex.c_str(), nullptr, 16);
  r = (value >> 16) & 0xFF;
  g = (value >> 8) & 0xFF;
  b = value & 0xFF;
}

uint32_t mixHex(const String &left, const String &right, float amount) {
  uint8_t r1, g1, b1, r2, g2, b2;
  rgbFromHex(left, r1, g1, b1);
  rgbFromHex(right, r2, g2, b2);
  return strip->Color(
    (uint8_t)(r1 + (int)((r2 - r1) * amount)),
    (uint8_t)(g1 + (int)((g2 - g1) * amount)),
    (uint8_t)(b1 + (int)((b2 - b1) * amount))
  );
}

uint32_t scaleHex(const String &hex, float amount) {
  uint8_t r, g, b;
  rgbFromHex(hex, r, g, b);
  return strip->Color((uint8_t)(r * amount), (uint8_t)(g * amount), (uint8_t)(b * amount));
}

uint32_t rainbowColor(uint16_t index, unsigned long now) {
  float turn = fmod((index / (float)max(ledCount, (uint16_t)1)) + now * 0.00008f * lightSpeed, 1.0f);
  float h = turn * 6.0f;
  float x = 1.0f - fabs(fmod(h, 2.0f) - 1.0f);
  float r = 0, g = 0, b = 0;
  if (h < 1) { r = 1; g = x; }
  else if (h < 2) { r = x; g = 1; }
  else if (h < 3) { g = 1; b = x; }
  else if (h < 4) { g = x; b = 1; }
  else if (h < 5) { r = x; b = 1; }
  else { r = 1; b = x; }
  return strip->Color((uint8_t)(r * 255), (uint8_t)(g * 255), (uint8_t)(b * 255));
}

void renderLights() {
  if (!strip) return;
  unsigned long now = millis();
  for (uint16_t i = 0; i < ledCount; i++) {
    uint32_t color = hexColor(lightColor);
    if (lightEffect == "off") color = 0;
    else if (lightEffect == "paint") color = hexColor(lightPixels[i].length() ? lightPixels[i] : lightColor);
    else if (lightEffect == "rainbow") color = rainbowColor(i, now);
    else if (lightEffect == "breath") {
      float wave = (sin(now * 0.0016f * lightSpeed) + 1.0f) * 0.5f;
      color = scaleHex(lightColor, 0.12f + wave * 0.88f);
    } else if (lightEffect == "chase") {
      uint16_t head = (uint16_t)(now * 0.004f * lightSpeed) % ledCount;
      uint16_t dist = (i + ledCount - head) % ledCount;
      color = dist == 0 ? hexColor(lightColor) : dist == 1 ? scaleHex(lightColor, 0.45f) : dist == 2 ? scaleHex(lightColor, 0.16f) : 0;
    } else if (lightEffect == "wave") {
      float wave = (sin(i * 0.55f - now * 0.003f * lightSpeed) + 1.0f) * 0.5f;
      color = mixHex(lightColor2, lightColor, wave);
    } else if (lightEffect == "sparkle") {
      uint8_t flash = random(0, 100);
      color = flash > 82 ? hexColor(lightColor) : scaleHex(lightColor2, 0.18f + flash / 500.0f);
    } else if (lightEffect == "gradient") {
      float amount = ledCount <= 1 ? 0 : i / (float)(ledCount - 1);
      color = mixHex(lightColor, lightColor2, amount);
    } else if (lightEffect == "fire") {
      float flicker = random(35, 100) / 100.0f;
      color = mixHex("3a0d08", lightColor, flicker);
    }
    strip->setPixelColor(i, color);
  }
  strip->show();
}

void loadConfig() {
  prefs.begin("tower", true);
  wifiSsid = prefs.getString("ssid", "");
  wifiPass = prefs.getString("pass", "");
  apiBase = prefs.getString("api", "");
  apiToken = prefs.getString("token", "");
  ledPin = prefs.getUChar("pin", DEFAULT_PIN);
  buttonPin = prefs.getUChar("btn", DEFAULT_BUTTON);
  ledCount = (uint16_t)prefs.getUInt("leds", DEFAULT_LEDS);
  brightness = prefs.getUChar("bright", 48);
  prefs.end();
  if (ledCount < 1) ledCount = 1;
  if (ledCount > 120) ledCount = 120;
}

void saveConfig() {
  prefs.begin("tower", false);
  prefs.putString("ssid", wifiSsid);
  prefs.putString("pass", wifiPass);
  prefs.putString("api", apiBase);
  prefs.putString("token", apiToken);
  prefs.putUChar("pin", ledPin);
  prefs.putUChar("btn", buttonPin);
  prefs.putUInt("leds", ledCount);
  prefs.putUChar("bright", brightness);
  prefs.end();
}

String htmlPage() {
  String page;
  page += F("<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>");
  page += F("<title>Alriyane Task Tower</title><style>");
  page += F("body{margin:0;background:#f4f0f8;color:#1c1722;font-family:Segoe UI,sans-serif}");
  page += F("main{max-width:28rem;margin:2rem auto;padding:1.4rem;background:#fff;border-radius:1.35rem;box-shadow:0 18px 40px -32px rgba(28,23,34,.55)}");
  page += F("h1{font-family:Georgia,serif;letter-spacing:-.03em}label{display:block;margin:.8rem 0 .3rem;font-size:.82rem;font-weight:600;color:#5c5468}");
  page += F("input{width:100%;box-sizing:border-box;border:1px solid #e4dceb;border-radius:12px;padding:.7rem .85rem}");
  page += F("button{margin-top:1.1rem;width:100%;min-height:44px;border:0;border-radius:12px;background:#593580;color:#fff;font-weight:600}");
  page += F("p{color:#5c5468;font-size:.92rem}</style></head><body><main>");
  page += F("<p style='color:#593580;font-weight:600'>Alriyane Digital</p><h1>Task Tower</h1>");
  page += F("<p>Join this board to Wi-Fi, then point it at the Task Tower API.</p><form method='POST' action='/save'>");
  page += "<label>Wi-Fi name</label><input name='ssid' value='" + wifiSsid + "' required>";
  page += "<label>Wi-Fi password</label><input name='pass' type='password' value='" + wifiPass + "'>";
  page += "<label>API address</label><input name='api' placeholder='http://192.168.1.10:3000' value='" + apiBase + "' required>";
  page += "<label>API token</label><input name='token' value='" + apiToken + "' required>";
  page += "<label>LED count</label><input name='leds' type='number' min='1' max='120' value='" + String(ledCount) + "'>";
  page += "<label>Data pin</label><input name='pin' type='number' min='0' max='21' value='" + String(ledPin) + "'>";
  page += "<label>Button pin</label><input name='btn' type='number' min='0' max='21' value='" + String(buttonPin) + "'>";
  page += F("<button type='submit'>Save and connect</button></form></main></body></html>");
  return page;
}

bool setupHeld() {
  pinMode(BOOT_BUTTON, INPUT_PULLUP);
  delay(40);
  if (digitalRead(BOOT_BUTTON) != LOW) return false;
  unsigned long start = millis();
  while (digitalRead(BOOT_BUTTON) == LOW && millis() - start < 1500) delay(20);
  return millis() - start >= 1400;
}

void startPortal() {
  portalMode = true;
  WiFi.mode(WIFI_OFF);
  delay(120);
  WiFi.mode(WIFI_AP);
  delay(80);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);
  bool apOk = WiFi.softAP(AP_SSID, AP_PASS, 1, 0, 4);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);
  delay(150);
  dns.start(DNS_PORT, "*", WiFi.softAPIP());
  Serial.print("Setup Wi-Fi ");
  Serial.print(AP_SSID);
  Serial.print(apOk ? " " : " failed ");
  Serial.println(WiFi.softAPIP());
  server.on("/", HTTP_GET, []() { server.send(200, "text/html", htmlPage()); });
  server.on("/save", HTTP_POST, []() {
    wifiSsid = server.arg("ssid");
    wifiPass = server.arg("pass");
    apiBase = server.arg("api");
    apiToken = server.arg("token");
    ledCount = (uint16_t)server.arg("leds").toInt();
    ledPin = (uint8_t)server.arg("pin").toInt();
    buttonPin = (uint8_t)server.arg("btn").toInt();
    if (apiBase.endsWith("/")) apiBase.remove(apiBase.length() - 1);
    saveConfig();
    server.send(200, "text/html", "<html><body style='font-family:Segoe UI;background:#f4f0f8;padding:2rem'><h1>Saved</h1><p>The tower is restarting.</p></body></html>");
    delay(600);
    ESP.restart();
  });
  server.onNotFound([]() { server.send(200, "text/html", htmlPage()); });
  server.begin();
  fillColor(strip->Color(40, 20, 70));
}

bool connectWifi() {
  if (wifiSsid.isEmpty()) return false;
  if (WiFi.status() == WL_CONNECTED) return true;
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(true);
  WiFi.setTxPower(WIFI_POWER_15dBm);
  WiFi.begin(wifiSsid.c_str(), wifiPass.c_str());
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 25000) {
    statusLed((millis() / 200) % 2);
    delay(50);
  }
  if (WiFi.status() == WL_CONNECTED) {
    statusLed(true);
    Serial.print("Tower IP ");
    Serial.println(WiFi.localIP());
    return true;
  }
  Serial.println("Wi-Fi retry");
  statusLed(false);
  return false;
}

void applyPayload(JsonDocument &doc) {
  brightness = doc["brightness"] | brightness;
  strip->setBrightness(brightness);
  deskMode = String((const char *)(doc["mode"] | "tower"));
  if (deskMode == "lights") {
    lightEffect = String((const char *)(doc["effect"] | "solid"));
    lightColor = String((const char *)(doc["color"] | "593580"));
    lightColor2 = String((const char *)(doc["color2"] | "ea3d60"));
    lightSpeed = doc["speed"] | lightSpeed;
    if (lightSpeed < 1) lightSpeed = 1;
    if (lightSpeed > 10) lightSpeed = 10;
    JsonArray pixels = doc["pixels"].as<JsonArray>();
    for (uint16_t i = 0; i < ledCount; i++) {
      lightPixels[i] = i < pixels.size() ? String((const char *)pixels[i]) : lightColor;
    }
    renderLights();
    return;
  }
  bool started = doc["started"] | false;
  JsonArray leds = doc["leds"].as<JsonArray>();
  if (!started) {
    pulseIdle();
    return;
  }
  for (uint16_t i = 0; i < ledCount; i++) {
    const char *hex = i < leds.size() ? leds[i].as<const char *>() : "000000";
    strip->setPixelColor(i, parseHex(hex));
  }
  strip->show();
}

bool beginApi(HTTPClient &http, const String &url) {
  http.setTimeout(15000);
  if (url.startsWith("https://")) {
    secureClient.setInsecure();
    return http.begin(secureClient, url);
  }
  return http.begin(plainClient, url);
}

void pressTask() {
  if (WiFi.status() != WL_CONNECTED || apiBase.isEmpty() || apiToken.isEmpty()) return;
  HTTPClient http;
  String url = apiBase + "/api/v1/task/press";
  http.setTimeout(8000);
  beginApi(http, url);
  http.addHeader("Authorization", "Bearer " + apiToken);
  int code = http.POST("");
  if (code == 200) {
    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, http.getString());
    if (!err) {
      lastError = "";
      applyPayload(doc);
      statusLed(true);
    } else {
      lastError = "Bad JSON";
    }
  } else {
    lastError = "HTTP " + String(code);
  }
  http.end();
}

void readButton() {
  bool pressed = digitalRead(buttonPin) == LOW;
  if (pressed && !buttonDown && millis() - lastPress > 280) {
    buttonDown = true;
    lastPress = millis();
    pressTask();
  } else if (!pressed) {
    buttonDown = false;
  }
}

bool pollTower() {
  if (WiFi.status() != WL_CONNECTED || apiBase.isEmpty() || apiToken.isEmpty()) return false;
  HTTPClient http;
  String url = apiBase + "/api/v1/tower";
  beginApi(http, url);
  http.addHeader("Authorization", "Bearer " + apiToken);
  int code = http.GET();
  if (code == 200) {
    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, http.getString());
    if (!err) {
      lastError = "";
      applyPayload(doc);
      statusLed(true);
      http.end();
      return true;
    }
    lastError = "Bad JSON";
  } else {
    lastError = "HTTP " + String(code);
    statusLed((millis() / 120) % 2);
  }
  Serial.print("Poll ");
  Serial.println(code);
  http.end();
  return false;
}

void setup() {
  Serial.begin(115200);
  statusLed(false);
  loadConfig();
  pinMode(buttonPin, INPUT_PULLUP);
  ensureStrip();
  fillColor(strip->Color(20, 10, 32));
  if (setupHeld() || wifiSsid.isEmpty()) {
    startPortal();
    return;
  }
  connectWifi();
}

void loop() {
  if (portalMode) {
    dns.processNextRequest();
    server.handleClient();
    if (millis() - lastBeat > 40) {
      lastBeat = millis();
      pulseIdle();
    }
    return;
  }
  if (WiFi.status() != WL_CONNECTED) {
    connectWifi();
    return;
  }
  readButton();
  if (deskMode == "lights" && millis() - lastBeat > 28) {
    lastBeat = millis();
    renderLights();
  }
  if (millis() - lastPoll > 2000) {
    lastPoll = millis();
    pollTower();
  }
}
