# syntax=docker/dockerfile:1
# Build context: the repository root.
ARG BUN_VERSION=1.4.5
ARG NODE_VERSION=26
ARG JDK_VERSION=17

FROM oven/bun:${BUN_VERSION}-slim AS bun
FROM eclipse-temurin:${JDK_VERSION}-jdk AS jdk

# Node runs the Expo CLI and the React Native Gradle plugin, Bun installs the
# dependencies, the JDK runs Gradle.
FROM node:${NODE_VERSION}-slim AS base
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bunx /usr/local/bin/
COPY --from=jdk /opt/java/openjdk /opt/java/openjdk
ENV JAVA_HOME=/opt/java/openjdk
ENV PATH=${PATH}:${JAVA_HOME}/bin
WORKDIR /repo

# The manifests alone, so the install layers below are reused until a
# dependency changes.
FROM base AS manifests
COPY . .
RUN find . -type f ! -name package.json ! -name bun.lock ! -name bunfig.toml -delete

FROM base AS build
# Versions required by React Native 0.88 (react-native/gradle/libs.versions.toml).
ARG ANDROID_CMDLINE_TOOLS=16111833
ARG ANDROID_PLATFORM=android-37.0
ARG ANDROID_BUILD_TOOLS=37.0.0
ARG ANDROID_NDK=27.1.12297006
# ABIs built into the APK: arm64 for devices, x86_64 for emulators.
ARG ANDROID_ARCHITECTURES=arm64-v8a,x86_64
ENV ANDROID_HOME=/opt/android-sdk
ENV PATH=${PATH}:${ANDROID_HOME}/cmdline-tools/latest/bin
# sdkmanager downloads the SDK over HTTPS and reads the system CA certificates.
ADD https://dl.google.com/android/repository/commandlinetools-linux-${ANDROID_CMDLINE_TOOLS}_latest.zip /tmp/tools.zip
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates unzip \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p ${ANDROID_HOME}/cmdline-tools \
    && unzip -q /tmp/tools.zip -d ${ANDROID_HOME}/cmdline-tools \
    && mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest \
    && rm /tmp/tools.zip \
    && yes | sdkmanager --licenses > /dev/null \
    && sdkmanager "platform-tools" "platforms;${ANDROID_PLATFORM}" "build-tools;${ANDROID_BUILD_TOOLS}" "ndk;${ANDROID_NDK}"

COPY --from=manifests /repo .
RUN bun install --frozen-lockfile --filter @area/mobile
COPY . .

WORKDIR /repo/apps/mobile
ENV NODE_ENV=production \
    EXPO_NO_TELEMETRY=1
# The release build embeds the JavaScript bundle; the debug APK does not.
RUN bunx expo prebuild --platform android --no-install
RUN --mount=type=cache,target=/root/.gradle \
    cd android \
    && ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=${ANDROID_ARCHITECTURES}

# The APK alone: `docker build --target apk --output . .` writes client.apk.
FROM scratch AS apk
COPY --from=build /repo/apps/mobile/android/app/build/outputs/apk/release/app-release.apk /client.apk

# Started with the shared volume mounted on /apk, copies the APK there and exits.
FROM busybox:stable AS runner
COPY --from=apk /client.apk /client.apk
CMD ["cp", "/client.apk", "/apk/client.apk"]
