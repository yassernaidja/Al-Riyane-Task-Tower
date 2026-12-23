#include <Adafruit_NeoPixel.h>
#include <ArduinoJson.h>
#include <DNSServer.h>
#include <HTTPClient.h>
#include <Preferences.h>
#include <WebServer.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

static const uint8_t STATUS_LED = 8;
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

void startPortal() {
  portalMode = true;
  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASS);
  delay(150);
  dns.start(DNS_PORT, "*", WiFi.softAPIP());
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
  WiFi.mode(WIFI_STA);
  WiFi.begin(wifiSsid.c_str(), wifiPass.c_str());
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 18000) {
    statusLed((millis() / 200) % 2);
    delay(50);
  }
  statusLed(WiFi.status() == WL_CONNECTED);
  return WiFi.status() == WL_CONNECTED;
}

void applyPayload(JsonDocument &doc) {
  brightness = doc["brightness"] | brightness;
  strip->setBrightness(brightness);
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

void pollTower() {
  if (WiFi.status() != WL_CONNECTED || apiBase.isEmpty() || apiToken.isEmpty()) return;
  HTTPClient http;
  String url = apiBase + "/api/v1/tower";
  http.setTimeout(8000);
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
    } else {
      lastError = "Bad JSON";
    }
  } else {
    lastError = "HTTP " + String(code);
    statusLed((millis() / 120) % 2);
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  statusLed(false);
  loadConfig();
  pinMode(buttonPin, INPUT_PULLUP);
  ensureStrip();
  fillColor(strip->Color(20, 10, 32));
  if (!connectWifi()) {
    startPortal();
    return;
  }
  Serial.print("Tower IP ");
  Serial.println(WiFi.localIP());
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
  }
  readButton();
  if (millis() - lastPoll > 1500) {
    lastPoll = millis();
    pollTower();
  }
}
