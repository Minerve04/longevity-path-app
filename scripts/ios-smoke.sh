#!/usr/bin/env bash
# Compile pour le simulateur, ouvre l'appli et prend une capture. Puis compile pour un vrai iPhone, sans signature.
set -ex
mkdir -p out
xcodebuild -version | tee out/xcode.txt
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination "generic/platform=iOS Simulator" -derivedDataPath build CODE_SIGNING_ALLOWED=NO build > ../../out/simulateur.log 2>&1 || { tail -60 ../../out/simulateur.log; exit 1; }
xcodebuild -project App.xcodeproj -scheme App -configuration Release -sdk iphoneos \
  -destination "generic/platform=iOS" -derivedDataPath build-device CODE_SIGNING_ALLOWED=NO build > ../../out/iphone.log 2>&1 || { tail -60 ../../out/iphone.log; exit 1; }
cd ../..
tail -3 out/simulateur.log out/iphone.log > out/compilation.txt; rm out/*.log
APP=$(find ios/App/build/Build/Products/Debug-iphonesimulator -maxdepth 1 -name "*.app" | head -1)
ls "$APP" | grep -i "PrivacyInfo" | tee out/confidentialite.txt
ID=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; print([x['udid'] for k,v in d.items() if 'iOS' in k for x in v if x['name'].startswith('iPhone')][-1])")
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" "$APP"
xcrun simctl launch "$ID" so.outspan.ulysse -AppleLanguages "(fr)" -AppleLocale fr_FR
sleep 25
xcrun simctl io "$ID" screenshot out/1-accueil.png
