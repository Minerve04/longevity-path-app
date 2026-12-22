#!/usr/bin/env bash
# Installe l'appli, l'ouvre, la ferme, puis avance l'horloge jusqu'au rappel de 20 h.
set -x
APP=so.outspan.ulysse
mkdir -p out
adb root; sleep 5; adb wait-for-device
adb shell settings put global auto_time 0
adb shell settings put global auto_time_zone 0
adb shell setprop persist.sys.timezone Europe/Paris
adb shell "setprop persist.sys.locale fr-FR; stop; start"
sleep 40; adb wait-for-device
until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 2; done
sleep 20
adb shell date 122212002026.00
adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS
adb logcat -c
adb shell am start -W -n $APP/.MainActivity
sleep 25
adb exec-out screencap -p > out/1-accueil.png
adb shell dumpsys alarm > out/a.txt; grep -c "Alarm{.*$APP" out/a.txt > out/alarmes.txt; rm out/a.txt
adb shell input keyevent KEYCODE_HOME; sleep 4
adb shell am kill $APP; sleep 2
adb shell pidof $APP > out/processus-avant.txt
# Sans alarme exacte, Android peut attendre jusqu'à une heure
adb shell date 122221052026.00
for i in $(seq 1 40); do
  sleep 15
  adb shell dumpsys notification --noredact > out/notifications.txt
  grep -q "pkg=$APP" out/notifications.txt && break
done
echo "attente: $((i*15)) s" > out/delai.txt
grep -A40 "pkg=$APP" out/notifications.txt | grep -E "android.title|android.text|pkg=" | head -5 | tee out/notification.txt
adb shell cmd statusbar expand-notifications; sleep 3
adb exec-out screencap -p > out/2-notification.png
adb shell cmd statusbar collapse
adb shell am start -W -n $APP/.MainActivity; sleep 8
adb exec-out screencap -p > out/3-reouverture.png
adb logcat -d | grep -iE "AndroidRuntime|Capacitor/Console|Capacitor.*[Ee]rror" | tail -60 > out/journal.txt
rm -f out/notifications.txt
grep -q "pkg=$APP" out/notification.txt
