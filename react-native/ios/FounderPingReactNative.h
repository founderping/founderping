#import <React/RCTBridgeModule.h>

#ifdef RCT_NEW_ARCH_ENABLED
#if __has_include(<RNFounderPingSpec/RNFounderPingSpec.h>)
#import <RNFounderPingSpec/RNFounderPingSpec.h>
#elif __has_include("RNFounderPingSpec.h")
#import "RNFounderPingSpec.h"
#endif

@interface FounderPingReactNative : NSObject <NativeFounderPingSpec>
@end
#else
@interface FounderPingReactNative : NSObject <RCTBridgeModule>
@end
#endif
