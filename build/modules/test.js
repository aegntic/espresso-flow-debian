const { SerialPort } = require('serialport');
const cobs = require('cobs');
const chargeCMD = require('./chargeCommands');

let port = null;
let receivedData = Buffer.alloc(0);

async function findPort(productId, vendorId) {
  return new Promise((resolve, reject) => {
    SerialPort.list()
      .then(ports => {
        const port = ports.find(
          port =>
            port.productId?.toLowerCase() === productId &&
            port.vendorId?.toLowerCase() === vendorId,
        );
        if (port) {
          resolve(port.path);
        } else {
          reject(new Error(`Port with productId ${productId} and vendorId ${vendorId} not found.`));
        }
      })
      .catch(err => {
        console.log(err);
        reject(err);
      });
  });
}

async function sendAndReadData() {
  const productId = 'ea60';
  const vendorId = '10c4';

  const baudRate = 115200;

  const sendDataInterval = 3000; // 4 seconds

  try {
    const portPath = await findPort(productId, vendorId);
    port = new SerialPort({
      path: portPath,
      baudRate: baudRate,
    });

    port.on('open', async () => {
      console.log('Serial port opened.');

      // Define a function to send data
      const sendData = () => {
        let dataChecksum = XORChecksum(chargeCMD.getBatteryInfo);
        let data = cobs.encode(
          Buffer.concat([Buffer.from(chargeCMD.getBatteryInfo), Buffer.from([dataChecksum])]),
        );
        data = Buffer.concat([data, Buffer.from([0x00])]);
        // Data to send
        const dataToSend = data;

        port.write(dataToSend, err => {
          if (err) {
            console.error('Error writing to serial port:', err);
          } else {
            console.log('Sent data: ', dataToSend);
          }
        });
      };

      // Call the sendData function initially and then every 4 seconds
      sendData();
      setInterval(sendData, sendDataInterval);
    });

    port.on('error', err => {
      console.error('Serial port error:', err);
    });

    port.on('data', data => {
      // Append the incoming data to a buffer
      receivedData = Buffer.concat([receivedData, data]);

      // Check if the received data ends with a null byte
      if (receivedData[receivedData.length - 1] === 0x00) {
        // Process the received data here
        const dataToProcess = receivedData.slice(0, receivedData.length - 1); // Exclude the null byte
        console.log('Received data:', dataToProcess);

        // Reset the receivedData buffer
        receivedData = Buffer.alloc(0);
      }
    });

    port.on('close', () => {
      console.log('Serial port is closed.');
    });

    port.on('disconnect', () => {
      console.log('Serial port is disconnected.');
    });
  } catch (error) {
    console.error('Error:', error.message);
  }
}

function XORChecksum(data) {
  let checksum = 0;
  for (let i = 0; i < data.length; i++) {
    checksum ^= data[i];
  }
  return checksum;
}

sendAndReadData();
