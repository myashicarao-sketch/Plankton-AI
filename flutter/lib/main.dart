import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:image_picker/image_picker.dart';
import 'package:geolocator/geolocator.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:tflite_flutter/tflite_flutter.dart';
import 'package:url_launcher/url_launcher.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(MaterialApp(debugShowCheckedModeBanner: false,
    theme: ThemeData.dark(), home: const Lab()));
}

class Lab extends StatefulWidget {
  const Lab({super.key});
  @override
  State<Lab> createState() => _LabState();
}

class _LabState extends State<Lab> {
  late final WebViewController web;
  Interpreter? classifier;
  bool online = false;
  static const cloud = bool.fromEnvironment('COMMUNITY');
  Future<void> call(String name, List<Object?> args) =>
      web.runJavaScript('$name(${args.map(jsonEncode).join(",")})');
  Future<void> status(String message) => call('nativeStatus',[message]);
  @override
  void initState() {
    super.initState();
    web = WebViewController();
    prepare();
  }
  Future<void> prepare() async {
    await web.setJavaScriptMode(JavaScriptMode.unrestricted);
    await web.setOnJavaScriptConfirmDialog((request) async {
      if(!mounted) return false;
      return await showDialog<bool>(context:context,builder:(ctx)=>AlertDialog(
        content:Text(request.message),actions:[
          TextButton(onPressed:()=>Navigator.pop(ctx,false),child:const Text('Cancel')),
          TextButton(onPressed:()=>Navigator.pop(ctx,true),child:const Text('Continue'))])) ?? false;
    });
    await web.setBackgroundColor(const Color(0xff090609));
    await web.addJavaScriptChannel('PlanktonNative',
        onMessageReceived: (m) => handle(m.message));
    await web.setNavigationDelegate(NavigationDelegate(
      onNavigationRequest: (r) async {
        final u = Uri.tryParse(r.url);
        if (u != null && u.scheme == 'file' && u.path.endsWith('/assets/Plankton.html')) {
          return NavigationDecision.navigate;
        }
        if (u != null && u.scheme == 'https' &&
            ['www.cdc.gov','www.noaa.gov','www.usgs.gov'].contains(u.host)) {
          await launchUrl(u, mode: LaunchMode.externalApplication);
        }
        return NavigationDecision.prevent;
      },
      onPageFinished: (_) async {
        if (cloud) {
          try {
            if (Firebase.apps.isEmpty) await Firebase.initializeApp();
            online = true;
            await call('enableCommunity',[]);
          } catch (_) {await status('Community unavailable. Local mode active.');}
        }
      }));
    try {
      classifier = await Interpreter.fromAsset('assets/glass.tflite');
    } catch (_) {debugPrint('Using bundled JS glass coefficients');}
    await web.loadFlutterAsset('assets/Plankton.html');
  }
  Future<void> handle(String message) async {
    try {
      final m = jsonDecode(message) as Map<String,dynamic>;
      switch (m['action']) {
        case 'classify':
          if (classifier == null) return;
          final row = (m['input'] as List).cast<num>().map((x)=>x.toDouble()).toList();
          if (row.length != 4) return;
          final out = [List<double>.filled(7,0)];
          classifier!.run([row],out);
          await call('liteScores',[m['seq'],out.first]);
          return;
        case 'image':
          final photo = await ImagePicker().pickImage(
            source:m['camera']==true ? ImageSource.camera : ImageSource.gallery,
            maxWidth:1600,maxHeight:1600,imageQuality:90,requestFullMetadata:false);
          if(photo==null) return;
          final bytes = await photo.readAsBytes();
          if(bytes.length>10485760) {await status('Choose a smaller image.');return;}
          final mime = bytes.first==137?'png':'jpeg';
          await call('mobilePhoto',['data:image/$mime;base64,${base64Encode(bytes)}',m['target']]);
          return;
        case 'location':
          var p = await Geolocator.checkPermission();
          if(p==LocationPermission.denied) p=await Geolocator.requestPermission();
          if(p!=LocationPermission.whileInUse && p!=LocationPermission.always) {
            await status('Enter coordinates manually.');return;
          }
          final pos=await Geolocator.getCurrentPosition().timeout(const Duration(seconds:20));
          await call('nativeLocation',[pos.longitude,pos.latitude]);
          return;
        case 'publish':
        case 'fetch':
          if(!online) return;
          final auth=FirebaseAuth.instance;
          if(auth.currentUser==null) await auth.signInAnonymously();
          final db=FirebaseFirestore.instance.collection('warnings');
          if(m['action']=='publish') {
            await db.add({'lat':m['lat'],'lon':m['lon'],'time':FieldValue.serverTimestamp(),'level':'High'});
            await status('Warning shared. Load the community map to refresh.');
          } else {
            final snap=await db.orderBy('time',descending:true).limit(100).get();
            final items=snap.docs.where((d)=>d.data()['time'] is Timestamp).map((d){
              final v=d.data();
              return {'lat':v['lat'],'lon':v['lon'],'time':(v['time'] as Timestamp).millisecondsSinceEpoch};
            }).toList();
            await call('communityPins',[items]);
          }
          return;
      }
    } catch (_) {await status('Action unavailable. Check permissions or connection.');}
  }
  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor:const Color(0xff090609),
    body:SafeArea(child:WebViewWidget(controller:web)));
  @override
  void dispose(){classifier?.close();super.dispose();}
}

