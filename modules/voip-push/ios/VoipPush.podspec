Pod::Spec.new do |s|
  s.name           = 'VoipPush'
  s.version        = '1.0.0'
  s.summary        = 'PushKit VoIP token and CallKit incoming calls for Dang.'
  s.description    = 'Registers for Apple VoIP pushes and reports incoming calls to CallKit.'
  s.author         = ''
  s.homepage       = 'https://danglifestyle.com'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
end
