require('dotenv').config();
const express = require("express");
const { getJson } = require("serpapi");

const app = express();

app.use(express.static("public"));

app.get("/api/indices", async (req, res) => {
    try {
        console.log("API Key:", process.env.SERPAPI_API_KEY ? "✅ Configurada" : "❌ NO configurada");
        
        const json = await getJson({
            engine: "google_finance_markets",
            trend: "indexes",
            api_key: process.env.SERPAPI_API_KEY
        });

        console.log("✅ Datos recibidos de SerpApi (índices)");
        res.json(json);

    } catch (error) {
        console.error("❌ Error con SerpApi:", error.message);
        console.error("Detalles:", error);

        res.status(500).json({
            error: "No se pudieron obtener los índices",
            details: error.message
        });
    }
});

app.get("/api/cryptos", async (req, res) => {
    try {
        console.log("Trayendo criptomonedas desde CoinGecko...");
        
        const response = await fetch(
            'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,cardano,solana,ripple&vs_currencies=usd&include_24hr_change=true'
        );
        
        if (!response.ok) {
            throw new Error(`CoinGecko HTTP ${response.status}`);
        }

        const jsonData = await response.json();
        
        // Transformar la respuesta a un formato similar al que espera el frontend
        const cryptos = Object.entries(jsonData).map(([key, value]) => ({
            name: key.charAt(0).toUpperCase() + key.slice(1),
            current_price: value.usd,
            price_change_percentage_24h: value.usd_24h_change
        }));
        
        console.log("✅ Datos recibidos de CoinGecko (cryptos)");
        res.json(cryptos);

    } catch (error) {
        console.error("❌ Error con CoinGecko:", error.message);

        res.status(500).json({
            error: "No se pudieron obtener las criptomonedas",
            details: error.message
        });
    }
});

app.get("/api/forex", async (req, res) => {
    try {
        const apiKey = process.env.EXCHANGE_RATE_API_KEY;

        if (!apiKey || apiKey === "TU_API_KEY_AQUI") {
            return res.status(400).json({
                error: "Falta EXCHANGE_RATE_API_KEY en el archivo .env"
            });
        }

        const symbols = ["EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY", "INR"];
        const base = "USD";

        console.log("Trayendo divisas desde ExchangeRate-API...");

        const response = await fetch(
            `https://v6.exchangerate-api.com/v6/${apiKey}/latest/${base}`
        );

        if (!response.ok) {
            const text = await response.text();
            throw new Error(`ExchangeRate-API HTTP ${response.status}: ${text}`);
        }

        const data = await response.json();

        if (data.result !== "success") {
            throw new Error(data['error-type'] || "Respuesta inválida de ExchangeRate-API");
        }

        const arsPorUSD = Number(data.conversion_rates.ARS);

        const divisas = symbols.map((symbol) => {
            const rateEnUSD = Number(data.conversion_rates[symbol]);
            const priceInARS = rateEnUSD > 0 ? arsPorUSD / rateEnUSD : 0;
            const porcentaje = 0;

            return {
                name: `${symbol}/ARS`,
                price: Number(priceInARS.toFixed(4)),
                price_movement: {
                    value: 0,
                    percentage: porcentaje,
                    movement: porcentaje >= 0 ? 'Up' : 'Down'
                }
            };
        });

        console.log("✅ Datos recibidos de ExchangeRate-API (divisas en pesos)");
        res.json(divisas);

    } catch (error) {
        console.error("❌ Error con ExchangeRate-API:", error.message);

        res.status(500).json({
            error: "No se pudieron obtener las divisas",
            details: error.message
        });
    }
});

app.listen(3000, () => {
    console.log("Servidor funcionando en http://localhost:3000");
});