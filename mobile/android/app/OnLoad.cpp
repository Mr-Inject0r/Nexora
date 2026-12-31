#include <DefaultTurboModuleManagerDelegate.h>
#include <FBReactNativeSpec.h>
#include <fbjni/fbjni.h>

// Core React Native modules only. MatrixPanel is registered by MatrixPackage.
JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
    return facebook::jni::initialize(vm, [] {
        facebook::react::DefaultTurboModuleManagerDelegate::javaModuleProvider =
            &facebook::react::FBReactNativeSpec_ModuleProvider;
    });
}
