#import "FounderPingReactNative.h"
#import <UIKit/UIKit.h>

#ifdef RCT_NEW_ARCH_ENABLED
#if __has_include(<RNFounderPingSpec/RNFounderPingSpec.h>)
#import <RNFounderPingSpec/RNFounderPingSpec.h>
#elif __has_include("RNFounderPingSpec.h")
#import "RNFounderPingSpec.h"
#endif

@interface FounderPingReactNative () <NativeFounderPingSpec>
@end
#endif

#if __has_include(<FounderPingReactNative/FounderPingReactNative-Swift.h>)
#import <FounderPingReactNative/FounderPingReactNative-Swift.h>
#elif __has_include("FounderPingReactNative-Swift.h")
#import "FounderPingReactNative-Swift.h"
#endif

static void FounderPingEnsureStarted(void) {
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    [FounderPingBridge start];
  });
}

@interface FounderPingAutoStart : NSObject
@end

@implementation FounderPingAutoStart

+ (void)load {
  @autoreleasepool {
    [[NSNotificationCenter defaultCenter]
        addObserverForName:UIApplicationDidFinishLaunchingNotification
                    object:nil
                     queue:[NSOperationQueue mainQueue]
                usingBlock:^(NSNotification * _Nonnull note) {
                  FounderPingEnsureStarted();
                }];
  }
}

@end

@implementation FounderPingReactNative

RCT_EXPORT_MODULE()

// Safe because `FounderPing.start()` dispatches all UIKit work asynchronously onto the main queue.
+ (BOOL)requiresMainQueueSetup {
  return NO;
}

- (instancetype)init {
  self = [super init];
  if (self) {
    FounderPingEnsureStarted();
  }
  return self;
}

RCT_EXPORT_METHOD(mount:(NSString *)touchpoint) {
  [FounderPingBridge mount:touchpoint];
}

RCT_EXPORT_METHOD(setUser:(NSString *)identifier) {
  NSString *value = [identifier isKindOfClass:[NSString class]] ? identifier : nil;
  [FounderPingBridge setUser:value];
}

RCT_EXPORT_METHOD(deleteData) {
  [FounderPingBridge deleteData];
}

RCT_EXPORT_METHOD(goLive) {
  [FounderPingBridge goLive];
}

RCT_EXPORT_METHOD(notifyIfLive:(NSString *)event
                  note:(NSString *)note
                  hasQuietMs:(BOOL)hasQuietMs
                  quietMs:(double)quietMs) {
  NSString *noteValue = [note isKindOfClass:[NSString class]] ? note : nil;
  [FounderPingBridge notifyIfLive:event
                             note:noteValue
                       hasQuietMs:hasQuietMs
                          quietMs:quietMs];
}

RCT_EXPORT_METHOD(hide) {
  [FounderPingBridge hide];
}

RCT_EXPORT_METHOD(useHostedPageForTesting:(NSString *)url) {
  [FounderPingBridge useHostedPageForTesting:url];
}

#ifdef RCT_NEW_ARCH_ENABLED
- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  return std::make_shared<facebook::react::NativeFounderPingSpecJSI>(params);
}
#endif

@end
