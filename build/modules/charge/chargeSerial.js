const { SerialPort } = require('serialport');
const cobs = require('cobs');
const chargeCMD = require('./chargeCommands');

let port = null;
var portOpen = false;
var portNotFoundCount = 0;
let dataToProcess = Buffer.alloc(0);
const SINK = 0;
const SOURCE = 1;

var ChargeBatteryInfo = {
  SOC: 0,
  SOH: 0,
  remainingCapacity: 0,
  fullCapacity: 0,
  voltage: 0,
  current: 0,
  temperature: 0,
  timeToEmpty: 0,
  timeToFull: 0,
  powerDirection: SINK,
};

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function checkPortOpen() {
  return !!port?.isOpen;
}

function XORChecksum(data) {
  let checksum = data.reduce((acc, curr) => acc ^ curr, 0);
  return checksum;
}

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
        reject(err);
      });
  });
}

async function ChargeInterface() {
  return new Promise(async (resolve, reject) => {
    let productId = 'ea60';
    let vendorId = '10c4';

    const baudRate = 115200;
    const sendDataInterval = 3000;

    let receivedData = Buffer.alloc(0);

    try {
      if (!port || port.isOpen === false) {
        const portPath = await findPort(productId, vendorId);

        port = new SerialPort({
          path: portPath,
          baudRate: baudRate,
        });

        await sleep(500);

        port.on('error', err => {
          console.error('Serial port error:', err);
          port = null;
          reject(err);
        });

        port.on('open', () => {
          console.log('Serial port opened');
          portOpen = true;
        });

        port.on('data', data => {
          receivedData = Buffer.alloc(0);
          receivedData = Buffer.concat([receivedData, data]);
          if (receivedData[receivedData.length - 1] === 0x00) {
            dataToProcess = receivedData.slice(0, receivedData.length);

            receivedData = Buffer.alloc(0);
            if (dataToProcess.length > 1) {
              resolve(true);
            } else {
              reject('Error reading response');
            }
          } else {
            dataToProcess = Buffer.alloc(0);
          }
        });
      } else {
        resolve(true);
      }
    } catch (err) {
      portOpen = false;
      reject(err);
    }
  }).catch(error => {});
}

async function SendData(data) {
  return new Promise(async (resolve, reject) => {
    try {
      if (port.isOpen) {
        portOpen = true;
        await port.write(data);
        resolve(true);
      } else {
        resolve(false);
      }
    } catch (err) {
      reject(err);
    }
  }).catch(error => {});
}

async function getChargeInfo(mainWindow) {
  try {
    let dataChecksum = XORChecksum(chargeCMD.getBatteryInfo);
    let data = cobs.encode(
      Buffer.concat([Buffer.from(chargeCMD.getBatteryInfo), Buffer.from([dataChecksum])]),
    );
    data = Buffer.concat([data, Buffer.from([0x00])]);

    if (!port || port.isOpen === false) {
      await ChargeInterface();
    }

    if ((await SendData(data)) !== true) {
      return false;
    }

    let receivedDataDec = cobs.decode(dataToProcess);

    // console.log("Received Data Decoded: ", receivedDataDec)

    const checksumByte = receivedDataDec[receivedDataDec.length - 2];
    const calculatedChecksum = XORChecksum(receivedDataDec.slice(0, receivedDataDec.length - 2));

    if (checksumByte === calculatedChecksum) {
      ChargeBatteryInfo.SOC = receivedDataDec[0];
      ChargeBatteryInfo.SOH = receivedDataDec[1];
      ChargeBatteryInfo.remainingCapacity = receivedDataDec.slice(2, 4).readUInt16BE();
      ChargeBatteryInfo.fullCapacity = receivedDataDec.slice(4, 6).readUInt16BE();
      ChargeBatteryInfo.voltage = receivedDataDec.slice(6, 8).swap16().readUInt16BE();
      ChargeBatteryInfo.current = receivedDataDec.slice(8, 10).swap16().readUInt16BE();
      ChargeBatteryInfo.temperature = (
        receivedDataDec.slice(10, 12).swap16().readUInt16BE() * 0.1 -
        273.15
      ).toFixed(2);
      ChargeBatteryInfo.timeToEmpty = receivedDataDec.slice(12, 14).swap16().readUInt16BE();
      ChargeBatteryInfo.timeToFull = receivedDataDec.slice(14, 16).swap16().readUInt16BE();
      ChargeBatteryInfo.powerDirection = receivedDataDec[16];

      mainWindow.webContents.send('chargeInfo', ChargeBatteryInfo);
      portNotFoundCount = 0;

      return ChargeBatteryInfo;
    } else {
      //console.log("Checksum is invalid.");
      return false;
    }
  } catch (err) {
    console.error('Error in getChargeInfo handler:', err);
    mainWindow.webContents.send('chargeInfo', false);
    portNotFoundCount = portNotFoundCount + 1;
    return false;
  }
}

const fastIntervalTime = 2000;
async function chargeLoop(mainWindow, intervalTime) {
  let timedOut = 0;
  const promise1 = new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve(true);
    }, intervalTime - fastIntervalTime);
  }).catch(err => {});

  const promise2 = new Promise(async (resolve, reject) => {
    while (!timedOut) {
      if (await getChargeInfo(mainWindow)) {
        break;
      }
      await sleep(fastIntervalTime);
    }
    resolve(true);
  }).catch(err => {});

  Promise.race([promise1, promise2])
    .then(() => {
      timedOut = 1;
      return;
    })
    .catch(err => {
      reject(err);
    });
}

module.exports = {
  ChargeBatteryInfo,
  ChargeInterface,
  XORChecksum,
  getChargeInfo,
  checkPortOpen,
  chargeLoop,
  SendData,
};
