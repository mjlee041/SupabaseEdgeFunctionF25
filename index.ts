import * as mqtt from 'npm:mqtt';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
// Supabase setup 
const SUPABASE_URL = "SUPABASEURL";
const SUPABASE_SERVICE_ROLE_KEY = "SERVICEROLEKEY";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
// MQTT setup 
const MQTT_BROKER = "mqtt://nam1.cloud.thethings.network:1883";
const MQTT_USERNAME = "gatech-effingham@ttn";
const MQTT_PASSWORD = "PASSWORD";
const MQTT_TOPIC = "v3/+/devices/+/up";
const client = mqtt.connect(MQTT_BROKER, {
  username: MQTT_USERNAME,
  password: MQTT_PASSWORD
});
// Event Handlers
client.on("connect", ()=>{
  console.log("Connected to MQTT Broker!");
  client.subscribe(MQTT_TOPIC, {
    qos: 0
  }, (err)=>{
    if (err) console.error("Subscription error:", err);
  });
});
client.on("error", (err)=>{
  console.error("MQTT Error:", err);
});
client.on("message", async (topic, message)=>{
  try {
    const payload = JSON.parse(message.toString());
    const deviceId = payload.end_device_ids?.device_id;
    const receivedAt = payload.received_at;
    const uplink = payload.uplink_message;
    const converted_time = new Date(receivedAt);
    const format_time = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric'
    });
    const formatted_time = format_time.format(converted_time);
    if (uplink?.f_port === 10 && uplink.decoded_payload && uplink.version_ids?.brand_id === "tektelic") {
      const dp = uplink.decoded_payload;
      const dataToInsert = {
        created_at: formatted_time,
        device_id: deviceId,
        ambient_temperature: dp.ambient_temperature,
        light_intensity: dp.light_intensity,
        relative_humidity: dp.relative_humidity,
        soil_temperature: dp.Input3_voltage_to_temp,
        soil_moisture: dp.watermark1_tension
      };
      const { data, error } = await supabase.from("SoilSensorReadings").insert(dataToInsert).select();
      if (error) throw error;
      console.log("Inserted Data:", data);
    }
  } catch (err) {
    console.error("Error processing message:", err);
  }
});
