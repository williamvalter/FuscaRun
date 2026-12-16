using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Text;
using System.Linq;
using System.Collections.Generic;
using System.Threading;
using System.Diagnostics;
using System.Web.Script.Serialization;

class Server {
    static Race race=new Race();
    static string path="/"+Guid.NewGuid().ToString("N").Substring(0,10)+"/";
    static byte[] game;
    static int count;
    static List<string> hosts=new List<string>();
    static bool Local(IPAddress ip){
        byte[] a=ip.GetAddressBytes();
        return a.Length==4&&(a[0]==127||a[0]==10||a[0]==172&&a[1]>=16&&a[1]<=31||a[0]==192&&a[1]==168||a[0]==169&&a[1]==254);
    }
    static void Send(Stream stream,byte[] data,bool html){
        byte[] headers=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: "+(html?"text/html":"application/json")+"; charset=utf-8\r\nContent-Length: "+data.Length+"\r\nConnection: keep-alive\r\nX-Frame-Options: DENY\r\nReferrer-Policy: no-referrer\r\nCache-Control: no-store\r\n\r\n");
        stream.Write(headers,0,headers.Length);stream.Write(data,0,data.Length);stream.Flush();
    }
    static void Serve(TcpClient c){
        try{
            if(!Local(((IPEndPoint)c.Client.RemoteEndPoint).Address))return;
            c.NoDelay=true;c.ReceiveTimeout=6000;c.SendTimeout=25000;
            var stream=c.GetStream();var input=new BufferedStream(stream,8192);
            var json=new JavaScriptSerializer();var buffer=new byte[8192];
            for(int n=0;n<3000;n++){
                int size=0;
                while(true){
                    int ch=input.ReadByte();if(ch<0||size>=buffer.Length)return;
                    buffer[size++]=(byte)ch;
                    if(size>=4&&ch==10&&buffer[size-2]==13&&buffer[size-3]==10&&buffer[size-4]==13)break;
                }
                string[] lines=Encoding.ASCII.GetString(buffer,0,size).Split(new[]{"\r\n"},StringSplitOptions.None);
                string host="",origin="";int length=-1;
                foreach(var line in lines.Skip(1)){
                    int i=line.IndexOf(':');if(i<0)continue;
                    string val=line.Substring(i+1).Trim();
                    switch(line.Substring(0,i).ToLowerInvariant()){
                        case "host":host=val;break;
                        case "origin":origin=val;break;
                        case "transfer-encoding":return;
                        case "content-length":if(length!=-1||!int.TryParse(val,out length)||length<0||length>512)return;break;
                    }
                }
                if(!hosts.Contains(host))return;
                if(lines[0]=="GET "+path+" HTTP/1.1"&&length<=0){Send(stream,game,true);continue;}
                if(lines[0]!="POST "+path+"sync HTTP/1.1"||length<1||origin!="http://"+host){
                    byte[] missing=Encoding.ASCII.GetBytes("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                    stream.Write(missing,0,missing.Length);return;
                }
                int read=0;
                while(read<length){int take=input.Read(buffer,read,length-read);if(take<1)return;read+=take;}
                string[] fields=Encoding.UTF8.GetString(buffer,0,length).Split('|');
                int keys,color;Guid uid;
                if(fields.Length!=5||!Guid.TryParseExact(fields[0],"N",out uid)||!int.TryParse(fields[2],out keys)||!int.TryParse(fields[3],out color))return;
                object result=race.Request(fields[0],fields[1],fields[4],color,keys);
                Send(stream,Encoding.UTF8.GetBytes(json.Serialize(result)),false);
            }
        }catch(IOException){}catch(SocketException){}catch(Exception ex){Console.WriteLine(ex.Message);}
        finally{c.Close();Interlocked.Decrement(ref count);}
    }
    static void Listen(TcpListener listener){
        while(true){
            TcpClient c=listener.AcceptTcpClient();
            if(Interlocked.Increment(ref count)>48){c.Close();Interlocked.Decrement(ref count);continue;}
            ThreadPool.QueueUserWorkItem(_=>Serve(c));
        }
    }
    static void Main(string[] args){
        bool test=args.Contains("--test");
        try{
            using(var s=typeof(Server).Assembly.GetManifestResourceStream("game")){
                using(var reader=new StreamReader(s,Encoding.UTF8)){
                    game=Encoding.UTF8.GetBytes(reader.ReadToEnd().Replace("connect-src 'none'","connect-src 'self'").Replace("const lanBuild=false;","const lanBuild=true;"));
                }
            }
            var ips=new List<IPAddress>();
            if(!test)foreach(var nic in NetworkInterface.GetAllNetworkInterfaces().Where(n=>n.OperationalStatus==OperationalStatus.Up&&n.NetworkInterfaceType!=NetworkInterfaceType.Loopback).OrderByDescending(n=>n.GetIPProperties().GatewayAddresses.Count)){
                foreach(var item in nic.GetIPProperties().UnicastAddresses)if(Local(item.Address)&&!ips.Contains(item.Address))ips.Add(item.Address);
            }
            ips.Add(IPAddress.Loopback);
            var listeners=new List<TcpListener>();
            foreach(var ip in ips){
                for(int port=8787;port<8807;port++){
                    try{
                        TcpListener l=new TcpListener(ip,port);l.Start(16);listeners.Add(l);hosts.Add(ip+":"+port);break;
                    }catch(SocketException){}
                }
            }
            if(listeners.Count==0)throw new Exception("Portas indisponiveis.");
            int workers,io;
            ThreadPool.GetMinThreads(out workers,out io);
            ThreadPool.SetMinThreads(Math.Max(workers,48+listeners.Count),io);
            foreach(var l in listeners){var listener=l;ThreadPool.QueueUserWorkItem(_=>Listen(listener));}
            Console.WriteLine("\n  FUSCARUN    /    SALA LOCAL    /    2 A "+Race.Capacity+" PILOTOS\n");
            if(hosts.Count==1&&!test)Console.WriteLine("  Sem rede local disponivel. Conecte ao Wi-Fi e abra de novo.");
            foreach(string h in hosts)if(test||!h.StartsWith("127."))Console.WriteLine("  http://"+h+path);
            Console.WriteLine("\n  Compartilhe o link com amigos no mesmo Wi-Fi.\n  Mantenha esta janela aberta. Feche-a para desligar a sala.");
            if(!test)try{Process.Start(new ProcessStartInfo("http://"+hosts[0]+path){UseShellExecute=true});}catch{}
            Thread.Sleep(Timeout.Infinite);
        }catch(Exception e){Console.WriteLine(e.Message);if(!test)Console.ReadLine();}
    }
}
