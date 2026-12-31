import assert from 'node:assert/strict';
import test from 'node:test';
import { within } from '../web/inside.js';

const A = 'Mozilla/5.0 (Linux; Android 15; SM-S928U Build/AP3A.240905.015.A2; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.34 Mobile Safari/537.36', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
test('browsers inside other apps are known by name', () => {
  for (const [ua, name] of [[A + ' Instagram 410.0.0.53.71 Android (35/15; 450dpi; 1080x2340; samsung; SM-S928U; e3q; qcom; en_US)', 'Instagram'], [I + ' Instagram 410.0.0.33.75 (iPhone16,2; iOS 18_7; en_US; en; scale=3.00; 1290x2796)', 'Instagram'], [A + ' [FB_IAB/FB4A;FBAV/540.0.0.41.107;IABMV/1;]', 'Facebook'], [I + ' [FBAN/FBIOS;FBAV/540.0.0.30.106;FBDV/iPhone16,2]', 'Facebook'], [A + ' [FB_IAB/Orca-Android;FBAV/540.0.0.21.105;]', 'Messenger'], [A + ' trill_420100 BytedanceWebview/d8a21c6', 'TikTok'], [A + ' musical_ly_2024201030 JsSdk/1.0 AppName/musical_ly BytedanceWebview/d8a21c6', 'TikTok'], [I + ' musical_ly_42.1.0 JsSdk/2.0 BytedanceWebview/d8a21c6', 'TikTok'], [I + ' [Pinterest/iOS]', 'Pinterest'], [A, 'this app']]) assert.equal(within(ua), name, ua);
});
test('real browsers, and the site on a home screen, are none', () => {
  for (const ua of ['Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', 'Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', I, I.replace('Mobile/', 'Version/18.7 Mobile/') + ' Safari/604.1', I.replace('Mobile/', 'CriOS/143.0.7499.38 Mobile/') + ' Safari/604.1', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Safari/605.1.15']) assert.equal(within(ua), null, ua);
});
