import 'package:flutter/material.dart';

import 'features/auth/presentation/splash_page.dart';

void main() {
  runApp(const IgnazysApp());
}

class IgnazysApp extends StatelessWidget {
  const IgnazysApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Ignazys',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorSchemeSeed: const Color(0xFF1E40AF),
        useMaterial3: true,
      ),
      home: const SplashPage(),
    );
  }
}