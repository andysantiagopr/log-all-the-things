
const express = require('express');
const fs = require('fs');
const app = express();

app.use((req, res, next) => {
// write your logging code here
//extracting raw data from the request and storing in variables:

const agent = req.headers['user-agent'] || 'unknown'; //req.headers is an obj containing all HTTP request headers. 'unknown' prevents code breaking with an undefined or null value. User-Agent is a str sent by the client (browser) that says: "this is what I am".
//example of what this will return: Chrome/121.0.0.0 Safari/537.36 or Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7).
//reason for req.headers[] with [] is due todashes being invalid in dot notation e.g., req.headers.user-agent, this is invalid.
//Alternative: req.get('User-Agent'). Does exact same thing. 
const time = new Date().toISOString(); //new Date() Creates a Date object representing the current moment (when the request is being handled). Internally the machine time: Tue Jan 21 2026 11:43:12 GMT-0800 (Pacific Standard Time). With .toISOString() converts the Date into a standardized string format called iso 8601. E.g., 2026-01-21T19:43:12.482Z.
const method = req.method; //req.method is a str that tells you what HTTP method the client used. E.g., GET / HTTP/1.1
const resource = req.originalUrl; //It returns the full path the client requested. E.g., GET /movies?title=batman HTTP/1.1, '/movies?title=batman'
const version = `HTTP/${req.httpVersion}`; //...,GET,/,HTTP/1.1,200.

res.on('finish', () => { //Registers a listener that runs after the response is fully sent
    const status = res.statusCode; //Read the FINAL HTTP status code (safe only after finish)
    const csvLine = `${agent},${time},${method},${resource},${version},${status}\n`;  // Build one CSV row using previously captured request data + status . \n ensures each request is written on a new line in log.csv
    console.log(csvLine); //Log CSV Rows to the console as required by the npm tests
    fs.appendFile('log.csv', csvLine, 'utf8', (err) => { // Asynchronously append the CSV row to log.csv using UTF-8 encoding
        if (err) console.error('Error appending to log.csv:', err);
        }); // Handle file write errors (permissions, missing file, etc.)
    });
        next(); // Pass control to the next middleware / route handler. 
    });

app.get("/", (req, res) => { 
  res.status(200).send("ok"); 
});

//The following endpoint turns raw CSV log data into structured JSON that clients can read
app.get('/logs', (req, res) => { //Registers a GET route at /logs.
    fs.readFile('log.csv', 'utf-8', (err, data) => { // Read log.csv asynchronously as a string

    if (err) { //if file read fails, respond with HTTP 500. 
      return res.status(500).json({ error: 'Could not read log.csv' });
    }

    const lines = data.split('\n').filter(line => line.trim() !== ''); //Full CSV file as a string, splits file into individual lines and remove empty lines by filtering using .trim(). 

    const headers = lines[0].split(','); //This reads the first line from the CSV file that contains the headers. By splitting it will give us the object keys. 

    const rows = lines.slice(1); // All remaining lines = log entries

    const logs = rows.map(row => { //Convert each CSV row into an object. 
      const values = row.split(','); //Split row into individual values.
      const entry = {}; //Creates empty log object. 

      for (let i = 0; i < headers.length; i++) { //Loop through each header index. 
        entry[headers[i]] = values[i] ?? ''; //Map header with value or fallback to empty string. 
      }
      return entry; //return completed log object.
    })
    res.json(logs); //Send array of log objects as JSON response
    });
});

module.exports = app;
