# Chương 3. Cách quản lý ứng dụng bằng công cụ Orchestration

Ở Chương 2, bạn đã học cách quản lý hạ tầng dưới dạng code. Trong chương này, bạn sẽ chuyển trọng tâm từ quản lý hạ tầng sang quản lý ứng dụng. Điều này đưa ta tới lĩnh vực của *công cụ orchestration*, là những công cụ được thiết kế để xử lý nhiều yêu cầu đặc thù của việc chạy ứng dụng.

Ví dụ, một yêu cầu là xác định cần chạy bao nhiêu bản sao của ứng dụng. Chạy một bản sao duy nhất, như bạn đã làm ở chương trước, là ổn để học, và với một số trường hợp sử dụng, một bản sao có thể là tất cả những gì bạn cần. Nhưng nếu công việc kinh doanh của bạn phụ thuộc vào ứng dụng đó, chỉ có một bản sao có thể gây ra vấn đề, như gián đoạn do sự cố phần cứng (ví dụ server chết), gián đoạn do sự cố phần mềm (ví dụ một bug làm ứng dụng crash), và gián đoạn do tải (ví dụ ứng dụng trở nên phổ biến đến mức vượt quá sức chứa của một server). Nói ngắn gọn, một bản sao duy nhất là một *single point of failure*. Để chạy ứng dụng trên production, thông thường bạn cần nhiều bản sao, gọi là *replica*, của ứng dụng.

Một số yêu cầu khác khi chạy ứng dụng gồm tự động restart nếu nó crash, deploy thêm replica khi tải cao, cân bằng tải giữa nhiều replica, giao tiếp với các ứng dụng khác, v.v. Nếu tìm quanh, bạn sẽ nhanh chóng thấy nhiều công cụ orchestration có thể lo các yêu cầu này, như Kubernetes, OpenShift, EC2, Amazon Elastic Container Service (ECS), Nomad, AWS Lambda, Google Cloud Functions và Azure Serverless. Nên dùng cái nào? Các công cụ này so với nhau ra sao?

Phần lớn công cụ orchestration có thể xếp vào một trong bốn nhóm sau:

- Server orchestration (ví dụ dùng Ansible để deploy code lên một cluster server)
- VM orchestration (ví dụ deploy VM vào một EC2 Auto Scaling group)
- Container orchestration (ví dụ deploy container vào một Kubernetes cluster)
- Serverless orchestration (ví dụ deploy function bằng AWS Lambda)

Để giúp bạn định hướng trong không gian orchestration, chương này sẽ đi qua từng nhóm. Trong quá trình đó, bạn sẽ làm các ví dụ deploy cùng một ứng dụng bằng từng cách tiếp cận, qua đó thấy các cách orchestration khác nhau thể hiện ra sao trên nhiều khía cạnh (ví dụ rollout bản cập nhật, load balancing, auto scaling và auto healing), để bạn chọn đúng công cụ cho công việc. Hãy bắt đầu bằng việc hiểu chính xác orchestration là gì và vì sao nó quan trọng.

## Giới thiệu về Orchestration

Trong thế giới nhạc cổ điển, nhạc trưởng chịu trách nhiệm orchestration: nhạc trưởng chỉ huy dàn nhạc, điều phối từng thành viên bắt đầu hay ngừng chơi, tăng hay giảm nhịp độ, chơi nhỏ hơn hay to hơn. Trong thế giới phần mềm, *công cụ orchestration* chịu trách nhiệm orchestration: nó chỉ huy các software cluster, điều phối từng ứng dụng khởi động hay dừng, tăng hay giảm tài nguyên phần cứng dành cho chúng, và tăng hay giảm số replica.

Ngày nay, với nhiều người, thuật ngữ "orchestration" gắn với Kubernetes, nhưng những nhu cầu bên dưới đã tồn tại từ khi lập trình viên đầu tiên chạy ứng dụng đầu tiên cho người khác dùng. Bất kỳ ai chạy ứng dụng trên production đều cần giải quyết hầu hết hoặc toàn bộ các *bài toán orchestration cốt lõi* sau:

- **Deployment**: Bạn cần một cách deploy một hay nhiều replica của ứng dụng lên server và định kỳ rollout bản cập nhật cho các replica, lý tưởng là người dùng không gặp downtime (gọi là *zero-downtime deployment*).
- **Scheduling**: Với mỗi deployment, bạn cần quyết định ứng dụng nào chạy trên server nào, bảo đảm mỗi ứng dụng có đủ tài nguyên (CPU, bộ nhớ, dung lượng đĩa) nó cần. Việc này gọi là *scheduling*. Với một số công cụ orchestration, bạn tự scheduling thủ công. Các công cụ khác cung cấp một *scheduler* làm việc này tự động, và scheduler này thường cài đặt một dạng *thuật toán bin packing* để cố dùng tài nguyên sẵn có hiệu quả nhất có thể.
- **Rollback**: Nếu có vấn đề khi rollout bản cập nhật, bạn cần cách rollback mọi replica về phiên bản trước.
- **Auto scaling**: Khi tải tăng hay giảm, bạn cần cách tự động scale ứng dụng lên hoặc xuống tương ứng. Với *vertical scaling*, bạn tăng hay giảm tài nguyên của các server hiện có, như CPU nhanh hơn, nhiều bộ nhớ hơn hoặc ổ cứng lớn hơn. Với *horizontal scaling*, bạn deploy thêm server và/hoặc thêm replica của ứng dụng trên các server.
- **Auto healing**: Bạn cần thứ gì đó giám sát ứng dụng, phát hiện khi chúng không khỏe mạnh (tức ứng dụng phản hồi không đúng hoặc không phản hồi), và tự động restart hoặc thay thế ứng dụng hay server không khỏe.
- **Load balancing**: Nếu bạn chạy nhiều replica, bạn có thể cần cách phân phối traffic giữa tất cả các replica đó.
- **Cấu hình**: Nếu bạn có nhiều environment, bạn cần cách cấu hình ứng dụng khác nhau ở mỗi environment (ví dụ dùng domain name khác hoặc thiết lập bộ nhớ khác ở dev, stage và prod).
- **Quản lý secret**: Bạn có thể cần cách truyền dữ liệu cấu hình nhạy cảm vào ứng dụng một cách an toàn (ví dụ password, API key).
- **Giao tiếp giữa các service**: Nếu bạn chạy nhiều ứng dụng, bạn có thể cần cho chúng cách giao tiếp với nhau, gồm cách tìm ra làm sao kết nối tới ứng dụng khác (*service discovery*), và các cách kiểm soát, giám sát giao tiếp đó, gồm authentication, authorization, encryption, xử lý lỗi và observability (*service mesh*).
- **Quản lý đĩa**: Nếu ứng dụng lưu dữ liệu trên ổ cứng, thì khi deploy các replica, bạn cần bảo đảm đúng ổ cứng đi tới đúng replica.

Qua nhiều năm, hàng chục cách tiếp cận đã được dùng để giải từng bài toán này. Ở thời tiền cloud, vì mỗi deployment on-prem mỗi khác, phần lớn công ty tự viết giải pháp riêng, thường là chắp nối nhiều script và công cụ để giải từng bài toán. Ngày nay, ngành đang bắt đầu chuẩn hóa quanh bốn kiểu giải pháp lớn: server orchestration, VM orchestration, container orchestration và serverless orchestration. Các mục sau đi sâu vào từng kiểu, bắt đầu với server orchestration.

## Server Orchestration

Cách tiếp cận nguyên thủy được dùng ở thời tiền cloud, và dù tốt hay xấu, vẫn còn khá phổ biến hiện nay, là làm như sau:

- Dựng một loạt server.
- Deploy ứng dụng lên các server đó.
- Khi cần rollout thay đổi, cập nhật server tại chỗ.

Tôi đã thấy các công ty dùng nhiều loại công cụ để cài đặt cách này, gồm công cụ configuration management (ví dụ Chef, Puppet và Ansible, như bạn đã thấy ở Chương 2), script deployment chuyên biệt (ví dụ Capistrano, Deployer, Mina; [danh sách đầy đủ](https://oreil.ly/ssxF4)), và có lẽ phổ biến nhất là ad hoc script.

Vì cách tiếp cận này có trước thời cloud, nó cũng có trước phần lớn nỗ lực tạo công cụ chuẩn hóa cho nó, và tôi không biết có tên gọi nào duy nhất, được chấp nhận chung cho nó. Hầu hết mọi người chỉ gọi là "công cụ deployment", vì deployment là trọng tâm chính (thay vì auto scaling, auto healing và service discovery). Trong cuốn sách này, tôi sẽ gọi nó là *server orchestration*, để phân biệt với các cách orchestration mới hơn mà bạn sẽ thấy sau, như VM orchestration và container orchestration.

> **Điểm cốt lõi 1**
>
> Server orchestration là cách tiếp cận cũ, theo hạ tầng mutable, dùng một tập server cố định mà bạn bảo trì và cập nhật tại chỗ.

Để cảm nhận server orchestration, hãy dùng Ansible. Ở Chương 2, bạn đã thấy cách deploy một EC2 instance bằng Ansible. Trong mục này, bạn sẽ thấy cách dùng Ansible để deploy nhiều instance chạy ứng dụng mẫu, cấu hình nginx phân phối tải giữa các instance, và rollout bản cập nhật trên các instance mà không có downtime.

### Ví dụ: Deploy ứng dụng an toàn và đáng tin cậy bằng Ansible

> **Code ví dụ**
>
> Nhắc lại, bạn có thể tìm mọi ví dụ code trong [repo trên GitHub](https://github.com/brikis98/devops-book) của sách.

Thứ đầu tiên bạn cần cho server orchestration là một loạt server. Bạn có thể khởi động vài EC2 instance bằng cách dùng lại Ansible playbook và file inventory đã tạo ở Chương 2. Vào thư mục [1] *fundamentals-of-devops* bạn đang dùng để làm các ví dụ trong sách, tạo thư mục con mới *ch3/ansible*, rồi copy vào đó *create_ec2_instances_playbook.yml* và *inventory.aws_ec2.yml* từ Chương 2:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/ansible
$ cp ch2/ansible/create_ec2_instances_playbook.yml ch3/ansible/
$ cp ch2/ansible/inventory.aws_ec2.yml ch3/ansible/
$ cd ch3/ansible
```

Lần này, bạn sẽ ghi đè các biến mặc định trong playbook để tạo nhiều EC2 instance với tên và port khác nhau. Để làm vậy, tạo file *sample-app-vars.yml* với nội dung như Ví dụ 3-1.

**Ví dụ 3-1. File biến của ứng dụng mẫu (**[***ch3/ansible/sample-app-vars.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/sample-app-vars.yml)**)**

```yaml
num_instances: 3
base_name: sample_app_instances
http_port: 8080
```

File biến này sẽ tạo ba server tên `sample_app_instances` cho phép request HTTP đến trên port 8080. Để chạy playbook, hãy authenticate với AWS rồi chạy lệnh `ansible-playbook`, thêm cờ `--extra-vars` để truyền file biến:

```bash
$ ansible-playbook \
  -v create_ec2_instances_playbook.yml \
  --extra-vars "@sample-app-vars.yml"
```

Tiếp theo, bạn cần tạo một file group variable để cấu hình SSH user, private key và thiết lập host key checking. Vì *sample-app-vars.yml* đặt `base_name` là `sample_app_instances`, hãy tạo file *group_vars/sample_app_instances.yml* với nội dung như Ví dụ 3-2.

**Ví dụ 3-2. Group variable của ứng dụng mẫu (**[***ch3/ansible/group_vars/sample_app_instances.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/group_vars/sample_app_instances.yml)**)**

```yaml
ansible_user: ec2-user
ansible_ssh_private_key_file: sample_app_instances.key
ansible_host_key_checking: false
```

Giờ bạn có thể cấu hình các server trong nhóm này để chạy ứng dụng Node.js mẫu, nhưng với bảo mật và độ tin cậy tốt hơn. Như đã giải thích ở "Watch Out for Snakes: These Examples Have Several Problems", code dùng để deploy ứng dụng ở các chương trước có vấn đề về bảo mật và độ tin cậy (ví dụ chạy ứng dụng bằng user root, lắng nghe trên port 80, và không tự động restart ứng dụng khi crash). Đã đến lúc sửa các vấn đề này và đưa code gần hơn tới mức có thể dùng trên production.

Tạo playbook mới tên *configure_sample_app_playbook.yml* với nội dung như Ví dụ 3-3.

**Ví dụ 3-3. Playbook của ứng dụng mẫu (**[***ch3/ansible/configure_sample_app_playbook.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/configure_sample_app_playbook.yml)**)**

```yaml
- name: Configure servers to run the sample-app
  hosts: sample_app_instances  ❶
  gather_facts: true
  become: true
  roles:
    - role: nodejs-app  ❷
    - role: sample-app  ❸
      become_user: app-user  ❹
```

Playbook này làm như sau:

❶ Nhắm tới nhóm `sample_app_instances`.

❷ Thay vì một role `sample-app` duy nhất làm mọi việc, như bạn thấy ở Chương 2, code trong chương này dùng hai role. Role đầu, tên `nodejs-app`, chịu trách nhiệm cấu hình server để chạy ứng dụng Node.js. Bạn sẽ thấy code của role này ngay sau đây.

❸ Role thứ hai tên `sample-app`, chịu trách nhiệm chạy ứng dụng mẫu. Bạn cũng sẽ thấy code của role này ngay sau đây.

❹ Role `sample-app` sẽ được thực thi dưới OS user `app-user`, một user do role `nodejs-app` tạo ra, thay vì dưới user root.

Với role `nodejs-app`, chỉ cần tạo một file, *roles/nodejs-app/tasks/main.yml*:

```text
roles
  └── nodejs-app
      └── tasks
          └── main.yml
```

Đưa code ở Ví dụ 3-4 vào *tasks/main.yml*.

**Ví dụ 3-4. Các task của role `nodejs-app` (**[***ch3/ansible/roles/nodejs-app/tasks/main.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/roles/nodejs-app/tasks/main.yml)**)**

```yaml
- name: Add Node Yum repo  ❶
  yum_repository:
    name: nodesource-nodejs
    description: Node.js Packages for x86_64 Linux RPM based distros
    baseurl: https://rpm.nodesource.com/pub_23.x/nodistro/nodejs/x86_64
    gpgkey: https://rpm.nodesource.com/gpgkey/ns-operations-public.key

- name: Install Node.js
  yum:
    name: nodejs

- name: Create app user  ❷
  user:
    name: app-user

- name: Install pm2  ❸
  npm:
    name: pm2
    version: latest
    global: true

- name: Configure pm2 to run at startup as the app user
  shell: eval "$(sudo -u app-user pm2 startup -u app-user | tail -n1)"
```

Role `nodejs-app` khá tổng quát, dùng được cho gần như mọi ứng dụng Node.js:

❶ Cài Node.js, giống như bạn đã thấy trước đây.

❷ Tạo OS user mới tên `app-user`. Việc này cho phép bạn chạy ứng dụng bằng user có quyền hạn chế hơn root.

❸ Cài PM2 và cấu hình để nó chạy khi boot. Bạn sẽ thấy PM2 là gì ngay sau đây.

Với role `sample-app`, tạo hai thư mục con, *files* và *tasks*:

```text
roles
  ├── nodejs-app
  └── sample-app
      ├── files
      │   ├── app.config.js
      │   └── app.js
      └── tasks
          └── main.yml
```

*app.js* chính là ứng dụng Node.js mẫu "Hello, World" mà bạn đã thấy ở Chương 1. Copy nó vào thư mục *files*:

```bash
$ cp ../../ch1/sample-app/app.js roles/sample-app/files/
```

*app.config.js* là file mới dùng để cấu hình PM2. Vậy PM2 là gì? PM2 là một *process supervisor*, là công cụ bạn dùng để chạy ứng dụng, giám sát chúng, restart sau khi reboot hay crash, và quản lý log của chúng. Process supervisor cung cấp một tầng *auto healing* cho các ứng dụng chạy lâu dài. Bạn sẽ thấy các kiểu auto healing khác ở "VM Orchestration".

Có nhiều process supervisor, gồm PM2, Supervisor và systemd ([danh sách đầy đủ](https://oreil.ly/C8HEr)), trong đó systemd là cái bạn nhiều khả năng dùng, vì nó được tích hợp sẵn trong phần lớn bản phân phối Linux ngày nay. Với ví dụ này, tôi chọn PM2 vì nó có các tính năng thiết kế riêng cho ứng dụng Node.js. Để dùng các tính năng đó, hãy tạo file cấu hình *app.config.js*, như Ví dụ 3-5.

**Ví dụ 3-5. File cấu hình PM2 (**[***ch3/ansible/roles/sample-app/files/app.config.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/roles/sample-app/files/app.config.js)**)**

```javascript
module.exports = {
  apps : [{
    name   : "sample-app",
    script : "./app.js",  ❶
    exec_mode: "cluster",  ❷
    instances: "max",
    env: {
      "NODE_ENV": "production"  ❸
    }
  }]
}
```

File này cấu hình PM2 làm như sau:

❶ Chạy *app.js* để khởi động ứng dụng.

❷ Chạy ở cluster mode, để thay vì một process Node.js duy nhất, bạn có mỗi CPU một process, bảo đảm ứng dụng dùng hết CPU trên server.

❸ Đặt biến môi trường `NODE_ENV` thành `production`, báo cho các ứng dụng và plugin Node.js chạy ở production mode.

Cuối cùng, tạo *tasks/main.yml* với nội dung như Ví dụ 3-6.

**Ví dụ 3-6. Các task của role `sample-app` (**[***ch3/ansible/roles/sample-app/tasks/main.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/roles/sample-app/tasks/main.yml)**)**

```yaml
- name: Copy sample app  ❶
  copy:
    src: ./
    dest: /home/app-user/sample-app

- name: Start sample app using pm2  ❷
  shell: pm2 start app.config.js
  args:
    chdir: /home/app-user/sample-app

- name: Save pm2 app list so it survives reboot  ❸
  shell: pm2 save
```

Code trên làm như sau:

❶ Copy code trong thư mục *files* (*app.js*, *app.config.js*) lên server.

❷ Dùng PM2 khởi động ứng dụng ở nền và bắt đầu giám sát nó.

❸ Lưu danh sách ứng dụng PM2 đang chạy để nếu server reboot, PM2 sẽ tự động restart các ứng dụng đó.

Các thay đổi này giải quyết những mối lo ở "Watch Out for Snakes: These Examples Have Several Problems": code an toàn hơn vì bạn không còn chạy dưới root; đáng tin cậy hơn vì bạn dùng process supervisor; và hiệu năng tốt hơn vì bạn dùng mọi CPU và chạy ở production mode.

Để thử code này, authenticate với AWS rồi chạy lệnh sau:

```bash
$ ansible-playbook -v -i inventory.aws_ec2.yml configure_sample_app_playbook.yml
```

Ansible sẽ tìm các server của bạn, và trên mỗi server, cài Node.js và chạy ứng dụng mẫu. Cuối cùng, bạn sẽ thấy địa chỉ IP của các server, như trong log output sau (đã lược bớt cho dễ đọc):

```text
PLAY RECAP ************************************
13.58.56.201               : ok=9    changed=8
3.135.188.118              : ok=9    changed=8
3.21.44.253                : ok=9    changed=8
```

Copy IP của một trong ba server, mở *http://<IP>:8080* trong trình duyệt, và bạn sẽ lại thấy dòng chữ "Hello, World!" quen thuộc.

Ba server rất tốt cho redundancy, nhưng không tốt lắm cho tính dễ dùng, vì người dùng thường chỉ muốn một endpoint duy nhất để gọi. Điều này đòi hỏi deploy một load balancer, như mô tả tiếp theo.

### Ví dụ: Deploy load balancer bằng Ansible và nginx

*Load balancer* là một phần mềm có thể phân phối tải giữa nhiều server hoặc ứng dụng. Bạn đưa cho người dùng một endpoint duy nhất để gọi, chính là load balancer, và bên dưới, load balancer chuyển tiếp request nhận được tới nhiều endpoint, dùng các thuật toán khác nhau (ví dụ round-robin, hash-based hoặc least-response-time) để xử lý request hiệu quả nhất có thể. Có nhiều lựa chọn load balancer, gồm loại bạn tự vận hành như Apache, nginx và HAProxy, cũng như managed load balancer như AWS Elastic Load Balancing (ELB) và Google Cloud Load Balancing ([danh sách đầy đủ](https://oreil.ly/UIFa9)).

Trên cloud, nhiều khả năng bạn sẽ dùng cloud load balancer, như sẽ thấy ở phần sau của chương. Tuy nhiên, để minh họa server orchestration, tôi quyết định cho bạn xem một ví dụ đơn giản hóa về cách tự chạy load balancer, vì các kỹ thuật server orchestration cũng phải dùng được on prem. Vì vậy, bạn sẽ deploy nginx.

Để làm vậy, bạn cần thêm một server. Bạn có thể deploy thêm một EC2 instance bằng cùng *create_ec2_instances_playbook.yml*, nhưng với file biến mới, *nginx-vars.yml*, có nội dung như Ví dụ 3-7.

**Ví dụ 3-7. File biến cho nginx (**[***ch3/ansible/nginx-vars.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/nginx-vars.yml)**)**

```yaml
num_instances: 1
base_name: nginx_instances
http_port: 80
```

Cái này tạo một EC2 instance duy nhất, tên `nginx_instances`, cho phép request trên port 80, là port mặc định của HTTP. Authenticate với AWS và chạy playbook với file vars này như sau:

```bash
$ ansible-playbook \
  -v create_ec2_instances_playbook.yml \
  --extra-vars "@nginx-vars.yml"
```

Lệnh này sẽ tạo thêm một EC2 instance bạn có thể dùng cho nginx. Vì `base_name` của instance đó là `nginx_instances`, đó cũng là tên group trong inventory, nên hãy cấu hình biến cho group này bằng cách tạo *group_vars/nginx_instances.yml* với nội dung như Ví dụ 3-8.

**Ví dụ 3-8. Group variable cho nginx (**[***ch3/ansible/group_vars/nginx_instances.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/group_vars/nginx_instances.yml)**)**

```yaml
ansible_user: ec2-user
ansible_ssh_private_key_file: nginx_instances.key
ansible_host_key_checking: false
```

Giờ bạn có thể cấu hình các server này để chạy nginx bằng một Ansible role tên `nginx` có trong repo GitHub *https://github.com/brikis98/devops-book-nginx-role*. Dùng role này sẽ cho bạn nếm trải cảm giác dùng role của bên thứ ba, như các role trên GitHub hoặc Ansible Galaxy. Role `nginx` cài nginx, cho nó lắng nghe trên port 80, và cấu hình nó load-balance mọi traffic tới URL `/` qua danh sách server bạn truyền vào bằng input variable `servers`. Để dùng role `nginx`, tạo file *requirements.yml* với nội dung như Ví dụ 3-9.

**Ví dụ 3-9. Khai báo role `nginx` làm dependency (**[***ch3/ansible/requirements.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/requirements.yml)**)**

```yaml
- name: nginx
  src: https://github.com/brikis98/devops-book-nginx-role
  version: 1.0.0
```

Tiếp theo, chạy lệnh `ansible-galaxy` để cài role:

```bash
$ ansible-galaxy role install -r requirements.yml
```

Giờ bạn có thể tạo playbook mới dùng role này trong file *configure_nginx_playbook.yml* với nội dung như Ví dụ 3-10.

**Ví dụ 3-10. Cấu hình nginx (**[***ch3/ansible/configure_nginx_playbook.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/configure_nginx_playbook.yml)**)**

```yaml
- name: Configure servers to run nginx
  hosts: nginx_instances  ❶
  gather_facts: true
  become: true
  roles:
    - role: nginx  ❷
      vars:  ❸
        servers: >-
          {{ groups['sample_app_instances']
             | map('extract', hostvars, 'private_dns_name')
             | map('regex_replace', '$', ':8080')
             | list }}
```

Playbook này làm như sau:

❶ Nhắm tới group `nginx_instances` bạn đã cấu hình trong inventory.

❷ Cấu hình các server trong group đó, dùng role `nginx` bạn vừa cài.

❸ Dùng cú pháp template Jinja để đặt input variable `servers` thành private IP address và port 8080 của từng server ứng dụng mẫu.

Authenticate với AWS và chạy playbook này như sau:

```bash
$ ansible-playbook -v -i inventory.aws_ec2.yml configure_nginx_playbook.yml
```

Chờ vài phút để mọi thứ deploy xong, cuối cùng bạn sẽ thấy log output trông như sau:

```text
PLAY RECAP
xxx.us-east-2.compute.amazonaws.com : ok=4    changed=2    failed=0
```

Giá trị bên trái, `xxx.us-east-2.compute.amazonaws.com`, là domain name bạn có thể dùng để truy cập server nginx. Nếu mở [*http://xxx.us-east-2.compute.amazonaws.com*](http://xxx.us-east-2.compute.amazonaws.com/) trong trình duyệt (lần này không có số port, vì nginx lắng nghe trên port 80, port mặc định của HTTP), bạn sẽ lại thấy "Hello, World!". Mỗi lần refresh trang, nginx sẽ gửi request đó tới một EC2 instance khác (gọi là load balancing kiểu *round-robin*). Chúc mừng, giờ bạn có một endpoint duy nhất để đưa cho người dùng, và endpoint đó sẽ tự động cân bằng tải giữa nhiều server!

### Ví dụ: Rollout bản cập nhật bằng Ansible

Giờ bạn đã thấy cách deploy bằng công cụ server orchestration, nhưng còn việc cập nhật thì sao? Một số công cụ configuration management hỗ trợ nhiều *deployment strategy* (chủ đề bạn sẽ tìm hiểu thêm ở Chương 5), như *rolling deployment* cập nhật server theo từng đợt, để luôn có một số server đang chạy và phục vụ traffic trong khi các server khác đang được cập nhật. Ví dụ 3-11 cho thấy cách cập nhật *configure_sample_app_playbook.yml* để làm rolling deployment.

**Ví dụ 3-11. Rolling deployment (**[***ch3/ansible/configure_sample_app_playbook.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/configure_sample_app_playbook.yml)**)**

```yaml
- name: Configure servers to run the sample-app

  # ... (other params omitted for clarity) ...

  serial: 1  ❶
  max_fail_percentage: 30  ❷
```

❶ Đặt `serial` là `1` báo cho Ansible áp dụng thay đổi lên từng server một. Vì bạn có tổng cộng ba server, điều này bảo đảm luôn có hai server phục vụ traffic trong khi một server tạm ngừng để cập nhật.

❷ Tham số `max_fail_percentage` báo cho Ansible hủy deployment nếu quá tỷ lệ phần trăm server này gặp lỗi khi nâng cấp. Đặt là 30% với ba server nghĩa là Ansible sẽ hủy deployment dù chỉ một server gặp lỗi, nên bạn không bao giờ mất quá một server vì bản cập nhật hỏng.

Hãy thử rolling deployment. Cập nhật đoạn text mà ứng dụng trả về trong *app.js*, như Ví dụ 3-12.

**Ví dụ 3-12. Cập nhật text phản hồi của ứng dụng (**[***ch3/ansible/roles/sample-app/files/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/ansible/roles/sample-app/files/app.js)**)**

```javascript
res.end('Fundamentals of DevOps!\n');
```

Và chạy lại playbook:

```bash
$ ansible-playbook -v -i inventory.aws_ec2.yml configure_sample_app_playbook.yml
```

Ansible sẽ rollout thay đổi lên từng server một. Khi xong, nếu refresh IP của nginx trong trình duyệt, bạn sẽ thấy dòng chữ "Fundamentals of DevOps!"

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Tìm cách scale số instance chạy ứng dụng mẫu từ ba lên bốn.
> - Thử restart một instance bằng AWS Console. nginx xử lý thế nào khi instance đang reboot? Sau khi reboot, ứng dụng mẫu còn hoạt động không?
> - Thử terminate một instance bằng AWS Console. nginx xử lý thế nào? Bạn khôi phục instance bằng cách nào?

Khi thử nghiệm xong với Ansible, bạn nên tự tay undeploy ba EC2 instance như đã minh họa ở Hình 1-9. Việc này bảo đảm tài khoản của bạn không bắt đầu phát sinh chi phí ngoài ý muốn.

Giờ bạn đã thấy server orchestration, hãy chuyển sang VM orchestration.

## VM Orchestration

Ý tưởng của *VM orchestration* là làm như sau:

- Tạo VM image đã cài đặt và cấu hình đầy đủ ứng dụng cùng mọi dependency.
- Deploy VM image lên một cluster server.
- Scale số server lên hay xuống tùy nhu cầu.
- Khi cần deploy bản cập nhật, tạo VM image mới, deploy lên server mới, rồi undeploy các server cũ.

Đây là cách tiếp cận hiện đại hơn một chút, hiệu quả nhất với các cloud provider như AWS, Google Cloud và Azure, nơi mọi server đều là server ảo, nên bạn có thể khởi động server mới và gỡ server cũ trong vài phút. Dù vậy, bạn cũng có thể dùng virtualization on prem với các công cụ như VMware, Citrix hoặc Microsoft Hyper-V. Ví dụ trong mục này là VM orchestration trên AWS, nhưng các khái niệm áp dụng cho hầu hết công cụ VM orchestration, dù trên cloud hay on prem.

> **Điểm cốt lõi 2**
>
> VM orchestration là cách tiếp cận theo hạ tầng immutable, deploy và quản lý VM image trên các server ảo hóa.

Hãy đi qua một ví dụ VM orchestration. Bạn sẽ học cách build VM image bằng Packer, deploy VM image lên nhiều instance, cấu hình load balancer phân phối tải giữa các instance, và rollout bản cập nhật trên các instance mà không có downtime.

### Ví dụ: Build VM image bằng Packer

Vào thư mục *fundamentals-of-devops* bạn đã tạo ở Chương 1 để làm các ví dụ trong sách, và tạo thư mục con mới cho code Packer:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/packer
```

Copy Packer template và script *install-node.sh* bạn đã tạo ở Chương 2 vào thư mục mới *ch3/packer*:

```bash
$ cp ch2/packer/sample-app.pkr.hcl ch3/packer/
$ cp ch2/packer/install-node.sh ch3/packer/
```

Bạn cũng nên copy *app.js* (ứng dụng mẫu) và *app.config.js* (file cấu hình PM2) từ ví dụ Ansible ở mục trước vào thư mục *ch3/packer/sample-app*:

```bash
$ mkdir -p ch3/packer/sample-app
$ cp ch3/ansible/roles/sample-app/files/app*.js ch3/packer/sample-app
```

Nếu bạn đã cập nhật *app.js* để trả về "Fundamentals of DevOps!" nhằm thử rolling deployment bằng Ansible, hãy đổi text phản hồi lại thành "Hello, World!" trong *ch3/packer/sample-app/app.js*, như Ví dụ 3-13:

**Ví dụ 3-13. Trả về "Hello, World!" (**[***ch3/packer/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/packer/sample-app/app.js)**)**

```javascript
res.end('Hello, World!\n');
```

Ví dụ 3-14 cho thấy những cập nhật cần làm với Packer template.

**Ví dụ 3-14. Cập nhật Packer template (**[***ch3/packer/sample-app.pkr.hcl***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/packer/sample-app.pkr.hcl)**)**

```hcl
build {
  sources = ["source.amazon-ebs.amazon-linux"]

  provisioner "file" {
    sources     = ["sample-app"]  ❶
    destination = "/tmp/"
  }

  provisioner "shell" {
    script       = "install-node.sh"
    pause_before = "30s"
  }
}
```

Code này chỉ thay đổi một chỗ trong Packer template:

❶ Copy thư mục *sample-app* lên server. Lưu ý ban đầu bạn copy nó vào thư mục */tmp*; tiếp theo bạn sẽ cập nhật script *install-node.sh* để chuyển nó đến đích cuối cùng.

Cập nhật *install-node.sh* như Ví dụ 3-15.

**Ví dụ 3-15. Cập nhật *install-node.sh* (**[***ch3/packer/install-node.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/packer/install-node.sh)**)**

```bash
#!/usr/bin/env bash

set -e

sudo tee /etc/yum.repos.d/nodesource-nodejs.repo > /dev/null <<EOF
[nodesource-nodejs]
baseurl=https://rpm.nodesource.com/pub_23.x/nodistro/nodejs/x86_64
gpgkey=https://rpm.nodesource.com/gpgkey/ns-operations-public.key
EOF
sudo yum install -y nodejs

sudo adduser app-user  ❶
sudo mv /tmp/sample-app /home/app-user  ❷
sudo chown -R app-user /home/app-user/sample-app  ❸
sudo npm install pm2@latest -g  ❹
eval "$(sudo -u app-user pm2 startup -u app-user | tail -n1)"  ❺
```

Đây là những cải tiến bảo mật và độ tin cậy giống như bạn đã làm ở mục server orchestration:

❶ Tạo `app-user`. Lệnh này cũng tự động tạo home folder cho `app-user`.

❷ Chuyển thư mục *sample-app* từ thư mục */tmp* sang home folder của `app-user`.

❸ Đặt `app-user` làm chủ sở hữu thư mục *sample-app*.

❹ Cài PM2.

❺ Cấu hình PM2 chạy khi boot (dưới `app-user`).

Để build AMI, authenticate với AWS rồi chạy:

```bash
$ cd ch3/packer
$ packer init sample-app.pkr.hcl
$ packer build sample-app.pkr.hcl
```

Khi build xong, Packer sẽ in ra ID của AMI mới tạo, và bạn sẽ deploy nó tiếp theo.

### Ví dụ: Deploy VM image trong Auto Scaling Group bằng OpenTofu

Bước tiếp theo là deploy AMI. Ở Chương 2, bạn đã dùng OpenTofu để deploy một AMI trên một EC2 instance. Mục tiêu bây giờ là thấy VM orchestration hoạt động, tức là deploy một *cluster* gồm nhiều server. Phần lớn cloud provider cung cấp một cách native để chạy VM trên cả cluster; AWS có Auto Scaling group (ASG), Google Cloud có managed instance group, và Azure có Scale Set ([danh sách đầy đủ](https://oreil.ly/ew1oB)). Trong ví dụ này, bạn sẽ dùng AWS ASG.

Hãy dùng một OpenTofu module tái sử dụng tên `asg` từ [repo code mẫu](https://github.com/brikis98/devops-book) của sách để deploy ASG. Bạn có thể tìm module trong thư mục *ch3/tofu/modules/asg*. Đây là một module đơn giản tạo ba resource chính:

- Một *launch template*, giống như bản thiết kế quy định cấu hình dùng cho mỗi EC2 instance.
- Một ASG dùng cấu hình trong launch template để tạo ra hàng loạt EC2 instance. ASG sẽ deploy các instance này vào *default VPC* (xem ghi chú "Default Virtual Private Cloud" bên dưới).
- Một security group kiểm soát traffic nào được vào và ra các instance.

> **Default Virtual Private Cloud**
>
> Phần lớn ví dụ AWS trong sách dùng default VPC. *VPC*, hay virtual private cloud, là một vùng cô lập trong tài khoản AWS của bạn, có mạng ảo và không gian địa chỉ IP riêng. Nhiều resource AWS, như EC2 instance, được deploy vào một VPC. Nếu bạn không chỉ định VPC rõ ràng, resource sẽ được deploy vào *default VPC*, vốn ổn cho việc học và thử nghiệm, nhưng không ổn cho production; bạn sẽ học cách tạo custom VPC cho production ở Chương 7.

Để dùng module `asg`, tạo thư mục *live/asg-sample* làm root module:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/tofu/live/asg-sample
$ cd ch3/tofu/live/asg-sample
```

Trong thư mục này, tạo *main.tf* với nội dung như Ví dụ 3-16.

**Ví dụ 3-16. Cấu hình module `asg` (**[***ch3/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/asg-sample/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "asg" {
  source  = "brikis98/devops/book//modules/asg"
  version = "1.0.0"

  name          = "sample-app-asg"  ❶
  ami_name      = "sample-app-packer-*"  ❷
  user_data     = filebase64("${path.module}/user-data.sh")  ❸
  app_http_port = 8080  ❹

  instance_type    = "t2.micro"  ❺
  min_size         = 3  ❻
  max_size         = 10  ❼
}
```

Code này đặt các tham số sau:

❶ `name`: Tên dùng cho launch template, ASG, v.v.

❷ `ami_name`: Tên AMI sẽ chạy trên mỗi EC2 instance. Code trên đặt giá trị này là tên AMI bạn đã build từ Packer template ở mục trước.

❸ `user_data`: Script user data chạy trên mỗi instance khi boot. Nội dung *user-data.sh* ở Ví dụ 3-17.

❹ `app_http_port`: Port cần mở trong security group để ứng dụng nhận được request HTTP.

❺ `instance_type`: Loại instance chạy trong ASG.

❻ `min_size`: Số instance tối thiểu chạy trong ASG.

❼ `max_size`: Số instance tối đa chạy trong ASG.

Tạo file *user-data.sh* với nội dung như Ví dụ 3-17.

**Ví dụ 3-17. Script user data (**[***ch3/tofu/live/asg-sample/user-data.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/asg-sample/user-data.sh)**)**

```bash
#!/usr/bin/env bash

set -e

su app-user <<'EOF'
cd /home/app-user/sample-app
pm2 start app.config.js
pm2 save
EOF
```

Script user data này chuyển sang `app-user`, vào thư mục *sample-app* nơi Packer đã copy code ứng dụng mẫu, dùng PM2 chạy ứng dụng mẫu, rồi lưu ứng dụng mẫu vào danh sách ứng dụng cần restart sau khi reboot.

Nếu chạy `apply` ngay bây giờ, bạn sẽ có một ASG với ba EC2 instance chạy ứng dụng mẫu. Tuy rất tốt cho redundancy, như đã bàn ở mục server orchestration, thường bạn muốn đưa cho người dùng chỉ một endpoint để gọi. Điều này đòi hỏi deploy load balancer, như mô tả tiếp theo.

### Ví dụ: Deploy Application Load Balancer bằng OpenTofu

Ở "Ví dụ: Deploy load balancer bằng Ansible và nginx", bạn đã tự deploy load balancer bằng nginx. Một lợi ích của cloud là bạn có thể dùng managed service để giải các bài toán phổ biến như load balancing; ví dụ AWS có ELB và Google Cloud có Cloud Load Balancer. Các service load balancer như AWS ELB có nhiều ưu điểm so với deployment nginx đơn giản hóa bạn đã làm trước đó:

- **Availability**: AWS tự động deploy nhiều server cho một ELB, nên bạn không bị gián đoạn nếu một server crash.
- **Scalability**: AWS tự động scale số server ELB lên hay xuống theo tải.
- **Bảo trì**: AWS tự động giữ load balancer luôn cập nhật, không downtime.
- **Bảo mật**: Load balancer của AWS được gia cố chống nhiều loại tấn công, bao gồm đáp ứng yêu cầu của nhiều tiêu chuẩn bảo mật như SOC 2, ISO 27001, HIPAA và PCI DSS.
- **Encryption**: AWS ELB giúp mã hóa dữ liệu truyền đi dễ dàng bằng HTTPS và TLS (bạn sẽ tìm hiểu ở Chương 8).

Nói rõ là bạn cũng làm được tất cả điều này với nginx, nhưng đó là khối công việc đáng kể. Dùng managed service cho load balancing có thể tiết kiệm rất nhiều thời gian, vì vậy hãy dùng AWS ELB. Có nhiều loại AWS ELB; loại phù hợp nhất với ứng dụng mẫu đơn giản này là [AWS Application Load Balancer (ALB)](https://oreil.ly/xAFWY).

Repo code mẫu của sách có module tên `alb` trong thư mục *ch3/tofu/modules/alb* bạn có thể dùng để deploy ALB. Đây là module đơn giản deploy ALB vào default VPC và cấu hình để chuyển tiếp mọi request tới server của bạn, đủ dùng cho chương này. Ví dụ 3-18 cho thấy cách cập nhật module `asg-sample` để dùng module `alb`.

**Ví dụ 3-18. Dùng module `alb` (**[***ch3/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/asg-sample/main.tf)**)**

```hcl
module "asg" {
  source  = "brikis98/devops/book//modules/asg"
  version = "1.0.0"

  # ... (other params omitted) ...
}
module "alb" {
  source  = "brikis98/devops/book//modules/alb"
  version = "1.0.0"

  name                  = "sample-app-alb"  ❶
  alb_http_port         = 80  ❷
  app_http_port         = 8080  ❸
  app_health_check_path = "/"  ❹
}
```

Code này đặt các tham số sau cho module `alb`:

❶ `name`: Tên dùng cho ALB và mọi resource khác.

❷ `alb_http_port`: Port ALB lắng nghe request HTTP.

❸ `app_http_port`: Port ứng dụng lắng nghe request HTTP. ALB sẽ gửi traffic tới port này. Nó cũng thực hiện *health check* trên port này, gửi cho mỗi server một request mỗi 30 giây, và chỉ coi server là healthy (do đó route traffic tới nó) nếu nó trả về 200 OK.

❹ `app_health_check_path`: Path trong ứng dụng dùng cho health check.

Còn thiếu một mảnh: làm sao ALB biết gửi traffic tới EC2 instance nào? Để nối ALB với ASG, hãy thực hiện các thay đổi ở Ví dụ 3-19.

**Ví dụ 3-19. Cập nhật module `asg` (**[***ch3/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/asg-sample/main.tf)**)**

```hcl
module "asg" {
  source  = "brikis98/devops/book//modules/asg"
  version = "1.0.0"

  # ... (other params omitted) ...

  target_group_arns = [module.alb.target_group_arn]
}
```

Đặt `target_group_arns` sẽ thay đổi hành vi của ASG như sau:

- **Tự đăng ký**: ASG giờ sẽ đăng ký các instance của nó với ALB, gồm các instance ban đầu khi bạn khởi tạo ASG, cũng như mọi instance được tạo sau này (ví dụ do deployment, auto healing hoặc auto scaling).
- **Auto healing**: Mặc định, tính năng auto healing trong ASG chỉ thay instance nếu nó crash (sự cố phần cứng), còn nếu ứng dụng crash (sự cố phần mềm) mà instance vẫn chạy, ASG sẽ không biết để thay. Đặt tham số `target_group_arns` cấu hình ASG dùng ALB cho health check, nên auto healing sẽ xử lý cả sự cố phần cứng lẫn phần mềm.

Thay đổi cuối cùng với module `asg-sample` là thêm domain name của load balancer làm output variable trong *outputs.tf*, như Ví dụ 3-20.

**Ví dụ 3-20. Output domain name của ALB (**[***ch3/tofu/live/asg-sample/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/asg-sample/outputs.tf)**)**

```hcl
output "alb_dns_name" {
  description = "The ALB's domain name"
  value       = module.alb.alb_dns_name
}
```

Để deploy module, authenticate với AWS rồi chạy các lệnh sau:

```bash
$ tofu init
$ tofu apply
```

Khi `apply` hoàn tất, bạn sẽ thấy domain name của ALB trong output:

```text
Apply complete! Resources: 10 added, 0 changed, 0 destroyed.

Outputs:

alb_dns_name = "sample-app-tofu-656918683.us-east-2.elb.amazonaws.com"
```

Mở domain name này trong trình duyệt, bạn sẽ lại thấy "Hello, World!". Chúc mừng, giờ bạn có một endpoint duy nhất, domain name của load balancer, để đưa cho người dùng, và khi người dùng gọi vào, load balancer sẽ phân phối request của họ tới mọi ứng dụng trong ASG!

Bạn đã thấy deployment ban đầu với VM orchestration, nhưng còn rollout bản cập nhật thì sao? Đó là chủ đề tiếp theo.

### Ví dụ: Rollout bản cập nhật bằng OpenTofu và Auto Scaling Group

Phần lớn công cụ VM orchestration hỗ trợ zero-downtime deployment. Ví dụ AWS ASG hỗ trợ rolling deployment qua tính năng [instance refresh](https://oreil.ly/Uq1dE). Ví dụ 3-21 cho thấy cách bật instance refresh trong module `asg`.

**Ví dụ 3-21. Bật instance refresh (**[***ch3/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/asg-sample/main.tf)**)**

```hcl
module "asg" {
  source  = "brikis98/devops/book//modules/asg"
  version = "1.0.0"

  # ... (other params omitted) ...

  instance_refresh = {
    min_healthy_percentage = 100  ❶
    max_healthy_percentage = 200  ❷
    auto_rollback          = true  ❸
  }
}
```

Code này đặt các tham số sau:

❶ `min_healthy_percentage`: Đặt 100% nghĩa là cluster sẽ không bao giờ có ít hơn số instance mong muốn (ban đầu là ba), kể cả trong lúc deployment. Trong khi server orchestration cập nhật instance tại chỗ, với VM orchestration bạn sẽ deploy instance mới, theo tham số kế tiếp.

❷ `max_healthy_percentage`: Đặt 200% nghĩa là để deploy bản cập nhật, cluster sẽ deploy các instance hoàn toàn mới, tối đa gấp đôi kích thước ban đầu của cluster, chờ instance mới qua health check, rồi undeploy instance cũ. Vậy nếu bắt đầu với ba instance, trong lúc deployment bạn sẽ lên sáu instance, ba mới và ba cũ, và khi instance mới qua health check, bạn trở về ba instance bằng cách undeploy các instance cũ.

❸ `auto_rollback`: Nếu có gì sai trong lúc deployment và instance mới không qua health check, thiết lập này sẽ tự động khởi động rollback, đưa cluster về trạng thái hoạt động trước đó.

Chạy `apply` thêm một lần nữa để bật thiết lập instance refresh. Xong rồi, bạn có thể thử rollout một thay đổi. Ví dụ, cập nhật *app.js* trong thư mục *packer* để trả về `Fundamentals of DevOps!`, như Ví dụ 3-22.

**Ví dụ 3-22. Cập nhật text phản hồi của ứng dụng (**[***ch3/packer/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/packer/sample-app/app.js)**)**

```javascript
res.end('Fundamentals of DevOps!\n');
```

Tiếp theo, trong thư mục *ch3/packer*, build AMI mới:

```bash
$ packer build sample-app.pkr.hcl
```

Khi Packer build xong, quay lại module `asg-sample` và chạy `apply` lần nữa. Module sẽ tự tìm AMI vừa build, và bạn sẽ thấy plan output trông như sau:

```text
$ tofu apply

OpenTofu will perform the following actions:

  # aws_autoscaling_group.sample_app will be updated in-place
  ~ resource "aws_autoscaling_group" "sample_app" {
      ~ launch_template {
          ~ version = "1" -> (known after apply)
        }
    }

  # aws_launch_template.sample_app will be updated in-place
  ~ resource "aws_launch_template" "sample_app" {
      ~ image_id       = "ami-0f5b3d9c244e6026d" -> "ami-0d68b7b6546331281…
      ~ latest_version = 1 -> (known after apply)
    }
```

Plan output này cho thấy launch template đã thay đổi, do AMI ID mới, và vì thế version của launch template dùng trong ASG cũng thay đổi. Việc này sẽ dẫn tới instance refresh. Gõ `yes`, nhấn Enter, và AWS sẽ khởi động quá trình instance refresh ở nền. Nếu bạn vào EC2 Console, bấm Auto Scaling Groups trong menu điều hướng bên trái, tìm ASG của mình, rồi bấm tab "Instance refresh", bạn sẽ thấy instance refresh đang diễn ra, như Hình 3-1.

![Hình 3-1. Dùng EC2 console để xem một ASG instance refresh đang diễn ra](images/03-how-to-manage-your-apps-by-using-orchestration-tools/fig-01.png)

*Hình 3-1. Dùng EC2 console để xem một ASG instance refresh đang diễn ra*

Trong quá trình này, ASG sẽ khởi tạo ba EC2 instance mới, và ALB sẽ bắt đầu health check chúng. Khi các instance mới bắt đầu qua health check, ASG sẽ undeploy các instance cũ, để lại ba instance mới chạy code mới. Toàn bộ quá trình mất khoảng năm phút.

Trong lúc deployment này, URL của load balancer phải luôn trả về response thành công, vì đây là zero-downtime deployment. Bạn có thể kiểm chứng bằng cách mở một tab terminal mới và chạy one-liner Bash sau (nhớ thay `<LOAD_BALANCER_URL>` bằng URL load balancer của bạn):

```bash
$ while true; do curl http://<LOAD_BALANCER_URL>; sleep 1; done
```

Code này chạy `curl`, một HTTP client, trong vòng lặp, gọi ALB mỗi giây một lần, cho bạn thấy zero-downtime deployment đang diễn ra. Trong vài phút đầu, bạn chỉ thấy response `Hello, World!` từ các instance cũ. Sau đó, khi instance mới bắt đầu qua health check, ALB sẽ bắt đầu gửi traffic tới chúng, và bạn sẽ thấy response từ ALB luân phiên giữa `Hello, World!` và `Fundamentals of DevOps!` Sau vài phút nữa, thông điệp `Hello, World!` sẽ biến mất, và bạn chỉ còn thấy `Fundamentals of DevOps!`, nghĩa là mọi instance cũ đã bị tắt. Output sẽ trông tương tự như sau:

```text
Hello, World!
Hello, World!
Hello, World!
Hello, World!
Hello, World!
Hello, World!
Fundamentals of DevOps!
Hello, World!
Fundamentals of DevOps!
Hello, World!
Fundamentals of DevOps!
Hello, World!
Fundamentals of DevOps!
Hello, World!
Fundamentals of DevOps!
Hello, World!
Fundamentals of DevOps!
Fundamentals of DevOps!
Fundamentals of DevOps!
Fundamentals of DevOps!
Fundamentals of DevOps!
```

Chúc mừng, bạn đã thấy VM orchestration hoạt động, gồm cả việc rollout thay đổi theo thực hành immutable infrastructure!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Để ASG deploy AMI mới nhất thì tiện cho test và phát triển, nhưng trên production, thường bạn muốn chỉ định chính xác version AMI cần deploy để không vô tình rollout code mới. Cập nhật Packer template để thêm một [input variable](https://oreil.ly/r-w9q) cho phép bạn chỉ định số version, và đưa số version đó vào tên AMI. Giờ bạn có thể đặt input variable `ami_name` trong module `asg` đúng bằng AMI muốn deploy.
> - Scale số instance trong ASG từ ba lên bốn. So với ví dụ server orchestration thì thế nào?
> - Thử terminate một instance bằng AWS Console. ALB xử lý thế nào? Còn ASG?

Khi thử nghiệm xong với ASG, chạy `tofu destroy` để undeploy toàn bộ hạ tầng.

Bạn đã thấy server orchestration và VM orchestration, và chúng so với nhau ra sao. Để có thêm một điểm so sánh nữa, hãy chuyển sang container orchestration.

## Container Orchestration

Với *container orchestration*, bạn làm như sau:

- Tạo container image đã cài đặt và cấu hình đầy đủ ứng dụng cùng mọi dependency.
- Deploy container image lên một cluster server, có thể nhiều container trên mỗi server, xếp chúng hiệu quả nhất có thể (bin packing).
- Tự động scale số server hoặc số container lên hay xuống tùy tải.
- Khi cần deploy bản cập nhật, tạo container image mới, deploy vào cluster, rồi undeploy container cũ.

Dù [container đã tồn tại hàng chục năm](https://oreil.ly/jyrlB), container orchestration bắt đầu bùng nổ độ phổ biến vào khoảng năm 2013, với sự xuất hiện của Docker, công cụ để build, chạy và chia sẻ container, và Kubernetes, một công cụ container orchestration. Lý do phổ biến là container và container orchestration có nhiều ưu điểm hơn VM và VM orchestration:

- **Tốc độ**: Container thường build nhanh hơn VM, nhất là khi có caching, và công cụ container orchestration thường deploy nhanh hơn VM. Trong khi chu trình build-và-deploy với VM mất 5–30 phút, với container chỉ 1–5 phút.
- **Hiệu quả**: Phần lớn công cụ container orchestration có scheduler tích hợp để quyết định server nào trong cluster chạy container nào, dùng thuật toán bin packing để dùng tài nguyên sẵn có hiệu quả nhất có thể.[2]
- **Tính khả chuyển**: Container và container orchestration được hỗ trợ gần như mọi nơi, gồm on prem và mọi cloud provider lớn. Hơn nữa, các công cụ container phổ biến nhất, Docker và Kubernetes, đều là open source.
- **Phát triển local**: Chạy VM để phát triển local tương đối hiếm, vì VM image khá nặng (file lớn, boot chậm, tốn CPU và bộ nhớ), và không có cách thực tế nào để chạy phần lớn công cụ VM orchestration ở local (ví dụ không có cách deploy AWS ASG trên máy của bạn). Ngược lại, chạy container trong môi trường phát triển local khá phổ biến, vì container nhẹ hơn (file nhỏ hơn, boot nhanh hơn, tốn ít CPU và bộ nhớ hơn), và dễ chạy công cụ container orchestration ở local (bạn sẽ sớm thấy ví dụ chạy Kubernetes local).
- **Chức năng**: Công cụ container orchestration giải được nhiều bài toán orchestration sẵn có hơn công cụ VM orchestration. Ví dụ, Kubernetes có giải pháp tích hợp cho deployment, cập nhật, auto scaling, auto healing, cấu hình, quản lý secret, service discovery và quản lý đĩa.

> **Điểm cốt lõi 3**
>
> Container orchestration là cách tiếp cận theo hạ tầng immutable, deploy và quản lý container image trên một cluster server.

Bạn đã thấy ở Chương 2 rất nhiều công cụ container để chọn, như Docker, Moby và CRI-O. Bạn cũng có rất nhiều công cụ orchestration để chọn, gồm Kubernetes, Nomad, Amazon ECS và OpenShift ([danh sách đầy đủ](https://oreil.ly/r5j54)). Phổ biến nhất, vượt xa phần còn lại, là Docker và Kubernetes — đến mức tên của chúng gần như đồng nghĩa với container và container orchestration — nên đó là trọng tâm của cuốn sách này.

Trong mục này, bạn sẽ học cách dùng Docker, tiếp đến Kubernetes, và cuối cùng là dùng Docker và Kubernetes trong AWS. Bắt đầu thôi!

### Ví dụ: Khóa học cấp tốc về Docker

Trước hết, [cài Docker Desktop](https://docs.docker.com/get-docker) (phiên bản tối thiểu 4.0). Cài xong, bạn sẽ có lệnh `docker` trên command line. Bạn có thể dùng lệnh `docker run` để chạy Docker image ở local:

```bash
$ docker run <IMAGE> [COMMAND]
```

Ở đây, `<IMAGE>` là Docker image cần chạy, và `[COMMAND]` là lệnh tùy chọn để thực thi. Ví dụ, đây là cách chạy Bash shell trong một Docker image Ubuntu 24.04 (cờ `-it` bật interactive shell):

```bash
$ docker run -it ubuntu:24.04 bash

Unable to find image 'ubuntu:24.04' locally
24.04: Pulling from library/ubuntu
Digest: sha256:3f85b7caad41a95462cf5b787d8a04604c
Status: Downloaded newer image for ubuntu:24.04

root@d96ad3779966:/#
```

Và thế là bạn đang ở trong Ubuntu! Nếu chưa từng dùng Docker, điều này có vẻ khá kỳ diệu. Thử chạy vài lệnh. Ví dụ, bạn có thể xem nội dung */etc/os-release* để xác minh mình thật sự đang ở trong Ubuntu:

```bash
root@d96ad3779966:/# cat /etc/os-release
PRETTY_NAME="Ubuntu 24.04 LTS"
(...)
```

Chuyện này xảy ra thế nào? Trước tiên, Docker tìm trong cache local image `ubuntu:24.04`. Nếu bạn chưa tải image đó, Docker tự động tải từ Docker Hub, là một *Docker registry* chứa các Docker image dùng chung. Image `ubuntu:24.04` là một Docker image public — image chính thức do team Docker duy trì — nên bạn tải được mà không cần authentication. Cũng có thể tạo Docker image private mà chỉ một số người dùng đã authenticate mới dùng được, như bạn sẽ thấy ở "Example: Push a Docker Image to ECR".

Khi image đã tải xong, Docker chạy image, thực thi lệnh `bash`, khởi động một Bash prompt tương tác để bạn gõ. Thử chạy lệnh `ls` để xem danh sách file:

```bash
root@d96ad3779966:/# ls -al
total 56
drwxr-xr-x   1 root root 4096 Feb 22 14:22 .
drwxr-xr-x   1 root root 4096 Feb 22 14:22 ..
lrwxrwxrwx   1 root root    7 Jan 13 16:59 bin -> usr/bin
drwxr-xr-x   2 root root 4096 Apr 15  2020 boot
drwxr-xr-x   5 root root  360 Feb 22 14:22 dev
drwxr-xr-x   1 root root 4096 Feb 22 14:22 etc
drwxr-xr-x   2 root root 4096 Apr 15  2020 home
lrwxrwxrwx   1 root root    7 Jan 13 16:59 lib -> usr/lib
(...)
```

Bạn có thể nhận ra đó không phải filesystem của mình. Đó là vì Docker image chạy trong container được cô lập ở mức user space. Khi ở trong container, bạn chỉ thấy filesystem, bộ nhớ, networking, v.v. của container đó. Mọi dữ liệu trong container khác, hay trên host OS bên dưới, bạn đều không truy cập được. Đây là một trong những đặc điểm khiến Docker hữu ích để chạy ứng dụng: định dạng image tự chứa đầy đủ, nên Docker image chạy giống hệt nhau dù bạn chạy ở đâu, và dù trên đó còn chạy gì khác. Để thấy điều này, ghi một đoạn text vào file *test.txt* như sau:

```bash
root@d96ad3779966:/# echo "Hello, World!" > test.txt
```

Tiếp theo, thoát container bằng Ctrl-D, và bạn sẽ quay lại command prompt ban đầu trên host OS. Nếu thử tìm file *test.txt* vừa ghi, bạn sẽ thấy nó không tồn tại; filesystem của container cô lập hoàn toàn với host OS.

Giờ thử chạy lại cùng Docker image đó:

```bash
$ docker run -it ubuntu:24.04 bash
root@3e0081565a5d:/#
```

Lưu ý lần này, vì image `ubuntu:24.04` đã được tải sẵn, container khởi động gần như tức thì. Đây là lý do khác khiến Docker hữu ích để chạy ứng dụng: khác với VM, container nhẹ, boot nhanh và tốn rất ít CPU hay bộ nhớ.

Bạn cũng có thể nhận thấy lần khởi động container thứ hai, command prompt trông khác. Đó là vì giờ bạn đang ở một container hoàn toàn mới, và mọi dữ liệu bạn ghi ở container trước không còn truy cập được. Chạy `ls -al`, bạn sẽ thấy file *test.txt* không tồn tại. Container không chỉ cô lập với host OS mà còn cô lập với nhau.

Nhấn Ctrl-D lần nữa để thoát container, và quay lại host OS, chạy `docker ps`:

```text
$ docker ps -a
CONTAINER ID   IMAGE            COMMAND    CREATED          STATUS
3e0081565a5d   ubuntu:24.04     "bash"     5 min ago    Exited (0) 16 sec…
d96ad3779966   ubuntu:24.04     "bash"     14 min ago   Exited (0) 5 min a…
```

Lệnh này hiển thị mọi container trên hệ thống, gồm cả những container đã dừng (những cái bạn đã thoát). Bạn có thể khởi động lại một container đã dừng bằng lệnh `docker start <ID>`, đặt `ID` là một ID từ cột `CONTAINER ID` trong output của `docker ps`. Ví dụ, đây là cách khởi động lại container đầu tiên (và gắn interactive shell vào nó bằng cờ `-ia`):

```bash
$ docker start -ia d96ad3779966
root@d96ad3779966:/#
```

Bạn có thể xác nhận đây đúng là container đầu tiên bằng cách in nội dung *test.txt*:

```bash
root@d96ad3779966:/# cat test.txt
Hello, World!
```

Nhấn Ctrl-D thêm lần nữa để thoát container và quay lại host OS.

Giờ bạn đã biết những điều cơ bản về Docker, hãy xem cần làm gì để tự tạo Docker image và dùng nó chạy web app.

### Ví dụ: Tạo Docker image cho ứng dụng Node.js

Hãy xem cách dùng container để chạy web app — cụ thể là ứng dụng Node.js mẫu bạn đã dùng xuyên suốt cuốn sách. Tạo thư mục mới tên *docker*:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/docker
$ cd ch3/docker
```

Copy *app.js* từ mục server orchestration vào thư mục *docker* (lưu ý: lần này bạn *không* cần copy *app.config.js*):

```bash
$ cp ../ansible/roles/sample-app/files/app.js .
```

Nếu bạn đã cập nhật *app.js* để trả về "Fundamentals of DevOps!" nhằm thử rolling deployment bằng Ansible, hãy đổi text phản hồi lại thành "Hello, World!" trong *ch3/docker/app.js*.

Tiếp theo, tạo file tên *Dockerfile*, với nội dung như Ví dụ 3-23.

**Ví dụ 3-23. Dockerfile cho ứng dụng Node.js mẫu (**[***ch3/docker/Dockerfile***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/docker/Dockerfile)**)**

❶ `FROM node:21.7`

❷ `WORKDIR /home/node/app`

❸ `COPY app.js .`

❹ `EXPOSE 8080`

❺ `USER node`

❻ `CMD ["node", "app.js"]`

Giống như bạn đã dùng Packer template để định nghĩa cách build VM image cho ứng dụng mẫu, *Dockerfile* này là template định nghĩa cách build Docker image cho ứng dụng mẫu. *Dockerfile* này làm như sau:

❶ Bắt đầu từ [Docker image Node.js chính thức trên Docker Hub](https://oreil.ly/JOc8r) làm base. Một ưu điểm của Docker là chia sẻ Docker image rất dễ, nên thay vì phải tự tìm cách cài Node.js, bạn dùng image chính thức do team Node.js duy trì.

❷ Đặt working directory cho phần còn lại của quá trình build.

❸ Copy *app.js* vào Docker image.

❹ Báo cho Docker image công bố rằng ứng dụng bên trong sẽ lắng nghe trên port 8080. Khi ai đó dùng Docker image của bạn, họ dùng thông tin này để biết cần forward port nào. Bạn sẽ thấy ví dụ ngay sau đây.

❺ Dùng user `node` (được tạo sẵn trong Docker image Node.js chính thức) thay vì user `root` khi chạy ứng dụng.

❻ Khi bạn chạy Docker image, đây sẽ là lệnh mặc định nó thực thi. Lưu ý thông thường bạn *không* cần dùng process supervisor cho Docker image, vì phần lớn công cụ container orchestration tự động giám sát process của container chúng chạy. Cũng lưu ý rằng gần như mọi công cụ container orchestration đều mong container của bạn chạy ứng dụng ở "foreground", block cho tới khi thoát, và ghi log thẳng ra `stdout` và `stderr`.

Để build Docker image từ *Dockerfile* này, dùng lệnh `docker build`:

```bash
$ docker build -t sample-app:v1 .
```

Cờ `-t` là tag (tên) cho Docker image. Code này đặt tên image là `sample-app` và version là `v1`. Sau này, nếu thay đổi ứng dụng mẫu, bạn có thể build Docker image mới và đặt version mới, như `v2`. Dấu chấm (`.`) ở cuối chỉ định thư mục hiện tại (phải là thư mục chứa *Dockerfile*) làm *build context*, là cách bạn cho Docker biết tập file nó được truy cập khi build. Khi build xong, bạn có thể dùng lệnh `docker run` để chạy image mới (với cờ `-it` và `--init` để Ctrl-C hoạt động đúng):

```bash
$ docker run -it --init sample-app:v1
 Listening on port 8080
```

Ứng dụng của bạn giờ đang lắng nghe trên port 8080! Tuy nhiên, nếu mở terminal mới trên host OS và thử truy cập ứng dụng mẫu, sẽ không được:

```bash
$ curl localhost:8080
curl: (7) Failed to connect to localhost port 8080: Connection refused
```

Vấn đề gì vậy? Thực ra đó không phải vấn đề mà là một tính năng! Docker container được cô lập khỏi host OS và các container khác, không chỉ ở mức filesystem mà cả networking. Nên tuy container đúng là đang lắng nghe trên port 8080, đó chỉ là port *bên trong* container, không truy cập được từ host OS. Nếu muốn expose một port của container ra host OS, bạn phải làm qua cờ `-p`.

Trước hết, nhấn Ctrl-C để tắt container `sample-app`. Lưu ý lần này là Ctrl-C, không phải Ctrl-D, vì bạn đang tắt một process chứ không phải thoát interactive prompt. Giờ chạy lại container, nhưng lần này với cờ `-p` như sau:

```bash
$ docker run -p 8080:8080 -it --init sample-app:v1
 Listening on port 8080
```

Thêm `-p 8080:8080` vào lệnh bảo Docker expose port 8080 bên trong container ra port 8080 của host OS. Bạn biết dùng port 8080 ở đây vì bạn tự build Docker image này, nhưng nếu đó là image của người khác, bạn có thể dùng `docker inspect` trên image, và lệnh đó sẽ cho biết những port image đó đã gắn nhãn bằng `EXPOSE`. Trong một terminal khác trên host OS, giờ bạn sẽ thấy ứng dụng mẫu hoạt động:

```bash
$ curl localhost:8080
Hello, World!
```

Chúc mừng, giờ bạn đã biết cách chạy web app ở local bằng Docker! Tuy nhiên, dùng trực tiếp `docker run` thì ổn cho test local và học tập, nhưng đó không phải cách bạn chạy ứng dụng Docker hóa trên production. Để làm vậy, thường bạn muốn dùng một công cụ container orchestration như Kubernetes, là chủ đề tiếp theo.

> **Dọn dẹp container**
>
> Mỗi lần dùng `docker run` rồi thoát, bạn để lại các container chiếm dung lượng đĩa. Bạn có thể dọn chúng bằng lệnh `docker rm <CONTAINER_ID>`, trong đó `CONTAINER_ID` là ID của container từ output của `docker ps`. Hoặc bạn có thể thêm cờ `--rm` vào lệnh `docker run` để Docker tự động dọn dẹp khi bạn thoát container.

### Ví dụ: Deploy ứng dụng Docker hóa bằng Kubernetes

Kubernetes (đôi khi gọi là *K8S*) là một công cụ container orchestration, nghĩa là nó là nền tảng để chạy và quản lý container trên server của bạn, gồm scheduling, auto healing, auto scaling, load balancing, v.v. Bên dưới, Kubernetes gồm hai phần chính, như Hình 3-2.

![Hình 3-2. Kiến trúc Kubernetes gồm một control plane và các worker node](images/03-how-to-manage-your-apps-by-using-orchestration-tools/fig-02.png)

*Hình 3-2. Kiến trúc Kubernetes gồm một control plane và các worker node*

Một Kubernetes cluster gồm hai phần sau:

- **Control plane**: Phần này chịu trách nhiệm quản lý Kubernetes cluster. Nó là "bộ não" của hệ thống, chịu trách nhiệm lưu state của cluster, giám sát container và điều phối các hành động trên toàn cluster. Nó cũng chạy *API server*, cung cấp API bạn dùng được từ công cụ command line (ví dụ `kubectl`), web UI (ví dụ Kubernetes Dashboard) và công cụ IaC (ví dụ OpenTofu) để điều khiển những gì đang diễn ra trong cluster.
- **Worker node**: Đây là các server dùng để chạy container workload của bạn. Worker node được control plane quản lý hoàn toàn; control plane bảo từng worker node nên chạy container nào.

Kubernetes là open source, và một trong những điểm mạnh là bạn có thể chạy nó ở bất cứ đâu: trên mọi cloud, on prem, và thậm chí trên máy tính cá nhân. Lát nữa trong chương này, bạn sẽ chạy Kubernetes trên cloud (trong AWS), nhưng hiện tại hãy bắt đầu nhỏ và chạy ở local. Việc này dễ nếu bạn cài bản Docker Desktop tương đối mới, vì nó tích hợp sẵn Kubernetes. Mở preferences của Docker Desktop, bạn sẽ thấy Kubernetes trong menu, như Hình 3-3.

![Hình 3-3. Bật Kubernetes trên Docker Desktop](images/03-how-to-manage-your-apps-by-using-orchestration-tools/fig-03.png)

*Hình 3-3. Bật Kubernetes trên Docker Desktop*

Đánh dấu ô Enable Kubernetes, bấm "Apply & restart", rồi chờ vài phút cho hoàn tất.

Trong lúc đó, [cài](https://kubernetes.io/docs/tasks/tools) [`kubectl`](https://kubernetes.io/docs/tasks/tools) (phiên bản tối thiểu 1.30), là công cụ command line để tương tác với Kubernetes. Để dùng `kubectl`, trước tiên bạn phải cập nhật file cấu hình của nó, nằm ở *$HOME/.kube/config* (thư mục *.kube* trong home directory), để cho nó biết kết nối tới Kubernetes cluster nào. Thuận tiện là khi bạn bật Kubernetes trong Docker Desktop, nó tự cập nhật file config này, thêm một entry `docker-desktop`, nên bạn chỉ cần bảo `kubectl` dùng cấu hình đó như sau:

```bash
$ kubectl config use-context docker-desktop
Switched to context "docker-desktop".
```

Giờ bạn có thể dùng `get nodes` để kiểm tra Kubernetes cluster có hoạt động không:

```bash
$ kubectl get nodes
NAME             STATUS   ROLES           AGE     VERSION
docker-desktop   Ready    control-plane   2m31s   v1.32.0
```

Lệnh `get nodes` hiển thị thông tin về mọi node trong cluster. Vì bạn chạy Kubernetes ở local, máy của bạn là node duy nhất, và nó vừa chạy control plane vừa làm worker node. Giờ bạn đã sẵn sàng chạy vài Docker container.

Để deploy thứ gì đó trong Kubernetes, bạn tạo các *object* Kubernetes, là những entity bền vững bạn ghi vào Kubernetes cluster (qua API server) để ghi lại ý định của mình (ví dụ ý định muốn một số Docker image cụ thể được chạy). Cluster chạy một *reconciliation loop*, liên tục kiểm tra các object bạn lưu trong đó và làm cho state của cluster khớp với ý định của bạn.

Có nhiều loại object Kubernetes. Loại ta sẽ dùng để deploy ứng dụng mẫu là *Kubernetes Deployment*, là cách declarative để quản lý một ứng dụng trong Kubernetes. Deployment cho phép bạn khai báo Docker image nào cần chạy, chạy bao nhiêu bản sao (replica), nhiều thiết lập cho các image đó (ví dụ CPU, bộ nhớ, số port, biến môi trường), v.v., rồi Deployment sẽ làm việc để bảo đảm các yêu cầu bạn khai báo luôn được đáp ứng.

Một cách tương tác với Kubernetes là tạo file YAML định nghĩa các object Kubernetes, rồi dùng lệnh `kubectl apply` để gửi các object đó lên cluster. Tạo thư mục mới tên *kubernetes* để chứa các file YAML này:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/kubernetes
$ cd ch3/kubernetes
```

Trong thư mục *kubernetes*, tạo file *sample-app-deployment.yml* với nội dung như Ví dụ 3-24.

**Ví dụ 3-24. K8S Deployment (**[***ch3/kubernetes/sample-app-deployment.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/kubernetes/sample-app-deployment.yml)**)**

```yaml
apiVersion: apps/v1
kind: Deployment  ❶
metadata:  ❷
  name: sample-app-deployment
spec:
  replicas: 3  ❸
  template:  ❹
    metadata:  ❺
      labels:
        app: sample-app-pods
    spec:
      containers:  ❻
        - name: sample-app  ❼
          image: sample-app:v1  ❽
          ports:
            - containerPort: 8080  ❾
          env:  ❿
            - name: NODE_ENV
              value: production
  selector:  ⓫
    matchLabels:
      app: sample-app-pods
```

File YAML này cho bạn rất nhiều chức năng chỉ với khoảng 20 dòng code:

❶ Từ khóa `kind` cho biết object Kubernetes này là một `Deployment`.

❷ Mọi object Kubernetes đều có metadata dùng để nhận diện và nhắm tới object đó trong các API call. Kubernetes dùng nhiều metadata và label để giữ hệ thống rất linh hoạt và loosely coupled. Code trên đặt tên Deployment là `sample-app-deployment`.

❸ Deployment sẽ chạy ba replica.

❹ Đây là *Pod template* — bản thiết kế — định nghĩa Deployment này sẽ deploy và quản lý cái gì. Nó tương tự launch template bạn đã thấy với AWS ASG. Trong Kubernetes, thay vì deploy từng container một, bạn deploy *Pod*, là nhóm container được thiết kế để deploy cùng nhau. Ví dụ, bạn có thể có một Pod gồm một container chạy web app (ví dụ ứng dụng mẫu) và một container khác thu thập metric của web app rồi gửi tới một service trung tâm (ví dụ Datadog). Block `template` này cho phép bạn cấu hình Pod, chỉ định container nào chạy, port dùng, biến môi trường cần đặt, v.v.

❺ Template có thể được dùng tách khỏi Deployment, nên nó có metadata riêng cho phép bạn nhận diện và nhắm tới template đó trong API call (đây là một ví dụ khác về việc Kubernetes cố gắng rất linh hoạt và decoupled). Code này đặt label `app` là `sample-app-pods`.

❻ Bên trong Pod template, bạn định nghĩa một hay nhiều container sẽ chạy trong Pod đó.

❼ Ví dụ này cấu hình chỉ một container, tên `sample-app`.

❽ Cấu hình container chạy Docker image bạn đã build trước đó.

❾ Báo cho Kubernetes rằng Docker image lắng nghe request trên port 8080.

❿ Đặt biến môi trường cho container. Code đặt biến `NODE_ENV` thành `production`.

⓫ Vì Deployment và template có thể được định nghĩa hoàn toàn tách biệt, bạn cần chỉ định một `selector` để cho Deployment biết nhắm tới Pod nào (lại một ví dụ nữa về việc Kubernetes cố gắng linh hoạt và decoupled).

Dùng lệnh `kubectl apply` để apply cấu hình Deployment:

```bash
$ kubectl apply -f sample-app-deployment.yml
deployment.apps/sample-app-deployment created
```

Lệnh này hoàn tất gần như tức thì. Làm sao biết nó có hiệu quả? Để trả lời, bạn có thể dùng `kubectl` khám phá cluster. Trước tiên, chạy `get deployments`, bạn sẽ thấy Deployment của mình:

```bash
$ kubectl get deployments
NAME                    READY   UP-TO-DATE   AVAILABLE   AGE
sample-app-deployment   3/3     3            3           1m
```

Ở đây, bạn thấy cách Kubernetes dùng metadata, vì tên Deployment (`sample-app-deployment`) đến từ block `metadata`. Bạn có thể dùng metadata đó trong API call. Ví dụ, để xem thêm chi tiết về một Deployment cụ thể, chạy `describe deployment <NAME>`, trong đó `<NAME>` là tên trong metadata:

```bash
$ kubectl describe deployment sample-app-deployment
Name:                   sample-app-deployment
CreationTimestamp:      Mon, 15 Apr 2024 12:28:19 -0400
Selector:               app=sample-app-pods
Replicas:               3 desired | 3 updated | 3 total | 3 available
StrategyType:           RollingUpdate
MinReadySeconds:        0
RollingUpdateStrategy:  0 max unavailable, 3 max surge
(... truncated for readability ...)
```

Deployment này báo cả ba replica đều available. Để xem các replica đó, chạy lệnh `get pods`:

```text
$ kubectl get pods
NAME                                     READY   STATUS    RESTARTS   AGE
sample-app-deployment-64f97797fb-hcskq   1/1     Running   0          4m23…
sample-app-deployment-64f97797fb-p7zjk   1/1     Running   0          4m23…
sample-app-deployment-64f97797fb-qtkl8   1/1     Running   0          4m23…
```

Và để xem chi tiết về một Pod cụ thể, copy tên của nó rồi chạy `describe pod`:

```bash
$ kubectl describe pod sample-app-deployment-64f97797fb-hcskq
Name:             sample-app-deployment-64f97797fb-hcskq
Node:             docker-desktop/192.168.65.3
Start Time:       Mon, 15 Apr 2024 14:08:04 -0400
Labels:           app=sample-app-pods
                  pod-template-hash=64f97797fb
Status:           Running
IP:               10.1.0.31
Controlled By:  ReplicaSet/sample-app-deployment-64f97797fb
Containers:
  sample-app:
    Image:          sample-app:v1
    Port:           8080/TCP
    Host Port:      0/TCP
(... truncated for readability ...)
```

Từ output này, bạn thấy các container đang chạy cho mỗi Pod, trong trường hợp này chỉ là một container mỗi Pod chạy Docker image `sample-app:v1` bạn đã build. Bạn cũng có thể xem log của một Pod bằng lệnh `logs`, hữu ích để hiểu chuyện gì đang xảy ra và debug:

```bash
$ kubectl logs sample-app-deployment-64f97797fb-hcskq
Listening on port 8080
```

À, đây là log output quen thuộc. Giờ bạn có ba replica của ứng dụng mẫu đang chạy. Nhưng, giống như bạn đã thấy với server orchestration và VM orchestration, người dùng chỉ muốn một endpoint, nên đã đến lúc deploy load balancer bằng Kubernetes.

### Ví dụ: Deploy load balancer bằng Kubernetes

Kubernetes hỗ trợ sẵn load balancing. Cách thiết lập điển hình là dùng một object Kubernetes khác, gọi là *Kubernetes Service*, là cách expose một ứng dụng chạy trong Kubernetes thành một service bạn giao tiếp được qua network. Ví dụ 3-25 cho thấy code YAML của một Kubernetes Service, bạn nên đặt vào file *sample-app-service.yml*.

**Ví dụ 3-25. Kubernetes Service (**[***ch3/kubernetes/sample-app-service.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/kubernetes/sample-app-service.yml)**)**

```yaml
apiVersion: v1
kind: Service  ❶
metadata:  ❷
  name: sample-app-loadbalancer
spec:
  type: LoadBalancer  ❸
  selector:
    app: sample-app-pods  ❹
  ports:
    - protocol: TCP
      port: 80  ❺
      targetPort: 8080  ❻
```

Code này làm như sau:

❶ Object Kubernetes này là một `Service`.

❷ Đặt tên Service là `sample-app-loadbalancer`.

❸ [3] Cấu hình Service làm load balancer. Bên dưới, tùy loại Kubernetes cluster bạn đang chạy và cách cấu hình cluster đó, kiểu load balancer thực tế bạn nhận được sẽ khác. Ví dụ, nếu chạy code này trong AWS, bạn sẽ có AWS ELB; nếu chạy trong Google Cloud, bạn có Cloud Load Balancer; và nếu chạy ở local, như bạn sắp làm, bạn có load balancer tích hợp trong bản phân phối Kubernetes của Docker Desktop.

❹ Phân phối traffic giữa các Pod bạn định nghĩa trong Deployment.

❺ Service sẽ nhận request trên port 80, port HTTP mặc định.

❻ Service sẽ chuyển tiếp request tới port 8080 của các Pod.

Bạn apply Service theo cách tương tự, dùng `kubectl apply`:

```bash
$ kubectl apply -f sample-app-service.yml
service/sample-app-loadbalancer created
```

Để xem Service có hoạt động không, dùng lệnh `get services`:

```text
$ kubectl get services
NAME                     TYPE          CLUSTER-IP     EXTERNAL-IP  PORT(S)…
kubernetes               ClusterIP     10.96.0.1      <none>       443/TCP…
sample-app-loadbalancer  LoadBalancer  10.111.250.21  localhost    80:3091…
```

Service đầu tiên trong danh sách là chính Kubernetes, bạn có thể bỏ qua. Cái thứ hai là Service bạn vừa tạo, tên `sample-app-loadbalancer` (dựa trên block `metadata` của nó). Bạn có thể xem thêm chi tiết về Service bằng lệnh `describe service`:

```bash
$ kubectl describe service sample-app-loadbalancer
Name:                     sample-app-loadbalancer
Selector:                 app=sample-app-pods
Type:                     LoadBalancer
LoadBalancer Ingress:     localhost
Port:                     <unset>  80/TCP
TargetPort:               8080/TCP
(... truncated for readability ...)
```

Bạn có thể thấy load balancer đang lắng nghe trên localhost, ở port 80, nên bạn có thể test bằng cách mở *http://localhost*:

```bash
$ curl http://localhost
Hello, World!
```

Chúc mừng, giờ bạn đã deploy được Docker container và load balancer bằng Kubernetes! Nhưng rollout bản cập nhật thì làm thế nào?

### Ví dụ: Rollout bản cập nhật bằng Kubernetes

Kubernetes Deployment hỗ trợ sẵn rolling update. Ví dụ 3-26 cho thấy cách cập nhật phần `spec` của Deployment để bật rolling update.

**Ví dụ 3-26. Bật rolling update (**[***ch3/kubernetes/sample-app-deployment.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/kubernetes/sample-app-deployment.yml)**)**

```yaml
spec:

  # (... other params omitted for clarity ...)
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 3
      maxUnavailable: 0
```

Cái này cấu hình Deployment thực hiện rolling update có thể deploy thêm tối đa ba Pod, tương tự instance refresh bạn đã thấy với ASG. Chạy `apply` để cập nhật Deployment với các thay đổi này:

```bash
$ kubectl apply -f sample-app-deployment.yml
deployment.apps/sample-app-deployment configured
```

Giờ hãy thay đổi ứng dụng mẫu trong *docker/app.js*, ví dụ trả về text `Fundamentals of DevOps!` thay vì `Hello, World!`, như Ví dụ 3-27.

**Ví dụ 3-27. Cập nhật text phản hồi của ứng dụng (**[***ch3/docker/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/docker/app.js)**)**

```javascript
res.end('Fundamentals of DevOps!\n')
```

Để deploy thay đổi này, trước tiên build Docker image mới, với `v2` làm version mới:

```bash
$ docker build -t sample-app:v2 .
```

Lần build này nhiều khả năng chạy chưa tới một giây. Đó là vì Docker có [build cache](https://oreil.ly/t-nu5) tích hợp, nếu dùng đúng, có thể tăng tốc build đáng kể. Tiếp theo, mở *sample-app-deployment.yml* một lần nữa, và trong phần `spec`, cập nhật `image` từ `sample-app:v1` thành `sample-app:v2`, như Ví dụ 3-28.

**Ví dụ 3-28. Dùng image v2 (**[***ch3/kubernetes/sample-app-deployment.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/kubernetes/sample-app-deployment.yml)**)**

```yaml
spec:

  # (... other params omitted for clarity ...)

    spec:
      containers:
        - name: sample-app
          image: sample-app:v2
```

Chạy `apply` thêm lần nữa để deploy thay đổi này:

```bash
$ kubectl apply -f sample-app-deployment.yml
deployment.apps/sample-app-deployment configured
```

Kubernetes sẽ khởi động rolling update, và nếu chạy `get pods` trong quá trình này, bạn sẽ thấy tối đa sáu Pod chạy cùng lúc (ba cũ, ba mới):

```text
$ kubectl get pods
NAME                                     READY   STATUS    RESTARTS   AGE
sample-app-deployment-64f97797fb-pnh96   1/1     Running   0          15m…
sample-app-deployment-64f97797fb-tmprp   1/1     Running   0          15m…
sample-app-deployment-64f97797fb-xmjfl   1/1     Running   0          15m…
sample-app-deployment-6c5ff6d6ff-fxqd4   1/1     Running   0          21s…
sample-app-deployment-6c5ff6d6ff-hvwjx   1/1     Running   0          21s…
sample-app-deployment-6c5ff6d6ff-krkcs   1/1     Running   0          21s…
```

Sau một lúc, ba Pod cũ sẽ bị undeploy, và chỉ còn lại các Pod mới. Lúc đó, load balancer sẽ trả về text mới:

```bash
$ curl http://localhost
Fundamentals of DevOps!
```

Chúc mừng, bạn đã thực hiện một zero-downtime rolling deployment bằng Kubernetes!

> **Tự tay thực hành**
>
> Tôi dùng YAML trong các ví dụ này để tránh đưa thêm công cụ, nhưng YAML thuần không phải lựa chọn tốt cho production, vì nó không hỗ trợ biến, templating, vòng lặp `for`, điều kiện và các tính năng ngôn ngữ lập trình khác cho phép tái sử dụng code. Trên production, bạn có thể muốn thử các công cụ như Helm, OpenTofu với Kubernetes provider, hoặc Kustomize ([danh sách đầy đủ](https://oreil.ly/7r5Tt)).

Khi test xong, tắt ứng dụng bằng cách chạy `kubectl delete`:

```bash
$ kubectl delete -f sample-app-deployment.yml
$ kubectl delete -f sample-app-service.yml
```

### Ví dụ: Deploy Kubernetes cluster trong AWS bằng EKS

Cho tới giờ, bạn chạy Kubernetes ở local, rất tốt cho học tập và test. Tuy nhiên, với deployment production, bạn cần chạy Kubernetes cluster trên server trong data center. Kubernetes là một hệ thống phức tạp, gần như là một cloud tự thân, và việc dựng cũng như bảo trì nó là công việc đáng kể. May mắn là nếu bạn dùng cloud, phần lớn cloud provider có dịch vụ managed Kubernetes giúp việc này đơn giản hơn nhiều. Cái bạn sẽ học dùng trong mục này là Amazon *Elastic Kubernetes Service* (EKS), có thể deploy và quản lý control plane cùng worker node cho bạn.

> **Cẩn thận rắn: EKS không nằm trong AWS free tier!**
>
> Tuy phần lớn ví dụ trong sách nằm trong AWS free tier, Amazon EKS thì không. Cụ thể, tuy worker node có thể thuộc free tier (tùy instance type bạn chọn), tính đến tháng 4/2025, [giá](https://oreil.ly/BZFWN) của control plane là 0,10 USD mỗi giờ.

Repo code mẫu của sách có module tên `eks-cluster` trong thư mục *ch3/tofu/modules/eks-cluster* bạn có thể dùng để deploy một EKS cluster đơn giản, gồm:

- Một control plane được quản lý hoàn toàn.
- Worker node được quản lý hoàn toàn. EKS hỗ trợ [nhiều loại worker node](https://oreil.ly/Es8sg); module `eks-cluster` dùng *EKS managed node group*, deploy worker node trong một ASG, nên bạn đang dùng VM orchestration cùng với container orchestration, dù VM orchestration gần như vô hình với bạn vì AWS lo hết chi tiết.
- IAM role với quyền tối thiểu mà control plane và worker node cần. AWS quản lý quyền qua service *Identity and Access Management* (IAM), nơi bạn có thể tạo *IAM policy*, là các tài liệu JSON cấp hoặc từ chối một số quyền. Để cấp cho EKS control plane và worker node quyền thực hiện một số hành động trong tài khoản AWS của bạn (ví dụ quyền khởi tạo EC2 instance), bạn tạo *IAM role* với IAM policy tương ứng, và cho phép control plane cùng worker node *assume* IAM role đó.
- Mọi thứ được deploy vào default VPC.

Để dùng module `eks-cluster`, tạo thư mục mới tên *live/eks-sample*:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/tofu/live/eks-sample
$ cd ch3/tofu/live/eks-sample
```

Trong thư mục đó, tạo *main.tf* với nội dung như Ví dụ 3-29.

**Ví dụ 3-29. Dùng module `eks-cluster` (**[***ch3/tofu/live/eks-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/eks-sample/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "cluster" {
  source  = "brikis98/devops/book//modules/eks-cluster"
  version = "1.0.0"

  name        = "eks-sample"  ❶
  eks_version = "1.32"  ❷

  instance_type        = "t2.micro"  ❸
  min_worker_nodes     = 3  ❹
  max_worker_nodes     = 10  ❺
}
```

Code này cấu hình các tham số sau:

❶ `name`: Tên dùng cho control plane, worker node, v.v.

❷ `eks_version`: Version Kubernetes cần dùng.

❸ `instance_type`: Loại instance chạy làm worker node.

❹ `min_worker_nodes`: Số worker node tối thiểu.

❺ `max_worker_nodes`: Số worker node tối đa.

Để deploy EKS cluster, authenticate với AWS rồi chạy các lệnh sau:

```bash
$ tofu init
$ tofu apply
```

Sau 3–5 phút, cluster sẽ deploy xong. Để khám phá cluster bằng `kubectl`, trước tiên bạn cần authenticate vào cluster. CLI `aws` có lệnh tích hợp cho việc này:

```bash
aws eks update-kubeconfig --region <REGION> --name <CLUSTER_NAME>
```

Ở đây, `<REGION>` là AWS region bạn deploy EKS cluster, và `<CLUSTER_NAME>` là tên EKS cluster. Code dùng lần lượt `us-east-2` và `eks-sample`, nên bạn có thể chạy:

```bash
aws eks update-kubeconfig --region us-east-2 --name eks-sample
```

Xong rồi, thử chạy `get nodes`:

```bash
$ kubectl get nodes
NAME                                          STATUS   ROLES    AGE
ip-172-31-21-41.us-east-2.compute.internal    Ready    <none>   5m
ip-172-31-34-203.us-east-2.compute.internal   Ready    <none>   5m
ip-172-31-4-188.us-east-2.compute.internal    Ready    <none>   5m
```

Output này hơi khác so với khi bạn chạy lệnh với Kubernetes cluster của Docker Desktop. Bạn sẽ thấy ba node, mỗi node là một EC2 instance trong managed node group của bạn.

Bước tiếp theo là thử deploy ứng dụng mẫu vào EKS cluster. Tuy nhiên có một vấn đề: bạn đã tạo Docker image cho ứng dụng mẫu, nhưng image đó chỉ nằm trên máy của bạn. EKS cluster trong AWS sẽ không lấy được image từ máy bạn, nên bạn cần push image lên một container registry mà EKS đọc được, như mô tả tiếp theo.

### Ví dụ: Push Docker image lên ECR

Bạn có thể lưu Docker image ở nhiều container registry, gồm Docker Hub, Amazon Elastic Container Registry (ECR) và GitHub Container Registry ([danh sách đầy đủ](https://oreil.ly/fLS6u)). Nếu bạn dùng AWS, cái dễ dùng nhất là ECR, nên hãy thiết lập nó.

Với mỗi Docker image muốn lưu trong ECR, bạn phải tạo một *ECR repository* (gọi tắt *ECR repo*). Repo code mẫu của sách có module tên `ecr-repo` trong thư mục *ch3/tofu/modules/ecr-repo* bạn có thể dùng để tạo ECR repo. Để dùng module `ecr-repo`, tạo thư mục mới tên *live/ecr-sample*:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/tofu/live/ecr-sample
$ cd ch3/tofu/live/ecr-sample
```

Trong thư mục đó, tạo *main.tf* với nội dung như Ví dụ 3-30.

**Ví dụ 3-30. Dùng module `ecr-repo` (**[***ch3/tofu/live/ecr-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/ecr-sample/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "repo" {
  source  = "brikis98/devops/book//modules/ecr-repo"
  version = "1.0.0"

  name = "sample-app"
}
```

Code này tạo một ECR repo tên `sample-app`. Thông thường, tên repo nên khớp tên Docker image.

Bạn cũng nên tạo *outputs.tf* với một output variable, như Ví dụ 3-31.

**Ví dụ 3-31. Output variable (**[***ch3/tofu/live/ecr-sample/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/ecr-sample/outputs.tf)**)**

```hcl
output "registry_url" {
  description = "URL of the ECR repo"
  value       = module.repo.registry_url
}
```

Code này output URL của ECR repo, thứ bạn cần để push và pull image. Để tạo ECR repo, chạy các lệnh sau:

```bash
$ tofu init
$ tofu apply
```

Sau vài giây, bạn sẽ thấy output `registry_url`:

```text
Apply complete! Resources: 1 added, 0 changed, 0 destroyed.

Outputs:
registry_url = "111111111111.dkr.ecr.us-east-2.amazonaws.com/sample-app"
```

Chép lại giá trị `registry_url` đó, vì bạn sẽ cần ngay.

Trước khi push Docker image lên ECR repo này, bạn phải build image với đúng *CPU architecture*. Mặc định, lệnh `docker build` build Docker image cho CPU architecture của chính máy bạn. Ví dụ, nếu bạn dùng MacBook đời mới với CPU ARM (ví dụ dòng M), Docker image sẽ được build cho kiến trúc `arm64`, sẽ không chạy trên EKS cluster bạn vừa deploy, vì các worker node `t2.micro` trong cluster đó dùng kiến trúc `amd64`.

Vì vậy, bạn cần bảo đảm build Docker image cho (các) kiến trúc bạn định deploy lên. May mắn là Docker giờ đi kèm lệnh `buildx`, giúp build Docker image cho nhiều kiến trúc dễ dàng. Lần đầu dùng `buildx`, bạn cần tạo một multiplatform builder cho các kiến trúc đích. Ví dụ, nếu bạn dùng Mac `arm64` và sẽ deploy lên server Linux `amd64`, dùng lệnh này:

```bash
$ docker buildx create \
  --use \
  --platform=linux/amd64,linux/arm64 \
  --name multi-platform-builder
```

Giờ bạn có thể chạy lệnh sau để build Docker image của ứng dụng mẫu cho cả hai kiến trúc (lưu ý dùng tag mới, `v3`, cho các image này):

```bash
$ docker buildx build \
  --platform=linux/amd64,linux/arm64 \
  --load \
  -t sample-app:v3 \
  .
```

> **Cẩn thận rắn: Bạn phải bật containerd cho image**
>
> Để dùng lệnh `docker buildx` với nhiều platform và cờ `--load`, bạn phải mở Docker Desktop, vào settings, đánh dấu "Use containerd for pulling and storing images", rồi bấm "Apply & restart". Nếu không, bạn sẽ gặp lỗi `docker exporter does not currently support exporting manifest lists`. Xem [buildx issue 59](https://oreil.ly/xbv12) để biết chi tiết.

Sau khi Docker image được build, để push lên ECR, bạn cần gắn tag cho nó bằng registry URL của ECR repo mà bạn lấy được từ output `registry_url`:

```bash
docker tag \
  sample-app:v3 \
  <YOUR_ECR_REPO_URL>:v3
```

Tiếp theo, bạn cần authenticate vào ECR repo, có thể làm bằng CLI `aws` và `docker`, nhớ thay đối số cuối bằng registry URL của ECR repo của chính bạn lấy từ output `registry_url`:

```bash
$ aws ecr \
  get-login-password \
  --region us-east-2 | \
  docker login \
  --username AWS \
  --password-stdin \
  <YOUR_ECR_REPO_URL>
```

Cuối cùng, bạn có thể push Docker image lên ECR repo:

```bash
$ docker push <YOUR_ECR_REPO_URL>:v3
```

Lần push đầu tiên, việc upload image có thể mất một hai phút. Các lần push sau sẽ nhanh hơn nhờ layer caching của Docker.

### Ví dụ: Deploy ứng dụng Docker hóa vào EKS cluster

Đến đây, bạn đã sẵn sàng deploy Docker image của ứng dụng mẫu vào EKS cluster. Thay đổi duy nhất cần làm với YAML bạn dùng để deploy ở local là đổi `image` trong *kubernetes/sample-app-deployment.yml* thành URL ECR repo `v3`, như Ví dụ 3-32.

**Ví dụ 3-32. Dùng URL ECR repo (**[***ch3/kubernetes/sample-app-deployment.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/kubernetes/sample-app-deployment.yml)**)**

```yaml
spec:

  # (... other params omitted for clarity ...)

    spec:
      containers:
        - name: sample-app
          image: <YOUR_ECR_REPO_URL>:v3
```

Giờ bạn có thể `apply` cả hai file YAML để deploy vào EKS cluster:

```bash
$ kubectl apply -f sample-app-deployment.yml
$ kubectl apply -f sample-app-service.yml
```

Sau một hai phút, nếu chạy lệnh `get pods`, bạn sẽ thấy tương tự như sau:

```text
$ kubectl get pods
NAME                                     READY   STATUS    RESTARTS   AGE
sample-app-deployment-59f5c6cd66-nk45z   1/1     Running   0          1m…
sample-app-deployment-59f5c6cd66-p5jxz   1/1     Running   0          1m…
sample-app-deployment-59f5c6cd66-pmjns   1/1     Running   0          1m…
```

Và nếu chạy `get services`, bạn sẽ thấy tương tự như sau:

```text
NAME                     TYPE          EXTERNAL-IP                     POR…
kubernetes               ClusterIP     <none>                          443…
sample-app-loadbalancer  LoadBalancer  xx.us-east-2.elb.amazonaws.com  80:…
```

Nếu nhìn vào `EXTERNAL-IP` của `sample-app-loadbalancer`, bạn sẽ thấy domain name của một AWS ELB. Mở URL này:

```bash
$ curl xx.us-east-2.elb.amazonaws.com
Fundamentals of DevOps!
```

Nếu gặp lỗi `Could not resolve host`, nhiều khả năng là load balancer vẫn đang khởi động hoặc health check chưa qua. Chờ thêm một hai phút rồi thử lại, bạn sẽ thấy text `Fundamentals of DevOps!`. Chúc mừng, giờ bạn đang chạy ứng dụng Docker hóa trong một Kubernetes cluster trên AWS!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Mặc định, nếu deploy một Kubernetes Service kiểu `LoadBalancer` vào EKS, EKS sẽ tạo *Classic Load Balancer*, một kiểu load balancer cũ hơn, nhìn chung không còn được khuyên dùng. Làm theo [tài liệu AWS](https://oreil.ly/qv-3Y) để deploy ALB thay thế.
> - Thử terminate một instance worker node bằng AWS Console. ELB xử lý thế nào? Còn EKS?

Khi thử nghiệm xong với EKS cluster, chạy `tofu destroy` trên cả module `eks-cluster` và `ecr-repo` để undeploy toàn bộ hạ tầng.

Giờ bạn đã thấy server orchestration, VM orchestration và container orchestration. Chỉ còn một cách orchestration để khám phá: serverless orchestration.

## Serverless Orchestration

Mọi lựa chọn orchestration bạn thấy tới giờ đều đòi hỏi bạn nghĩ về và quản lý server mình dùng, dù mỗi bước lên bậc thang abstraction thì ít hơn một chút. Ý tưởng của *serverless* là cho phép bạn tập trung hoàn toàn vào code ứng dụng, không phải nghĩ tới server chút nào. Dĩ nhiên vẫn có server ở đó, nhưng chúng ở hậu trường và được quản lý hoàn toàn thay bạn.

Mô hình nguyên thủy được gọi là "serverless" là *functions as a service* (FaaS), hoạt động như sau:

- Tạo một *deployment package* chỉ chứa mã nguồn để chạy một function (thay vì cả ứng dụng).
- Upload deployment package lên *serverless provider*, thường là cloud provider như AWS, Google Cloud hoặc Azure (dù bạn cũng có thể dùng công cụ như [Knative](https://knative.dev/docs/) để thêm hỗ trợ serverless vào Kubernetes cluster on prem).
- Cấu hình serverless provider để *trigger* function của bạn khi có một số event (ví dụ request HTTP, upload file, message mới trong queue).
- Khi trigger kích hoạt, serverless provider thực thi function, truyền cho nó thông tin về event làm input, và trong một số trường hợp, lấy dữ liệu function trả về làm output rồi chuyển đi nơi khác (ví dụ gửi làm response HTTP).
- Để deploy bản cập nhật, bạn tạo deployment package mới, upload lên serverless provider, và provider sẽ dùng nó để phản hồi mọi trigger sau đó.

> **Điểm cốt lõi 4**
>
> Serverless orchestration là cách tiếp cận theo hạ tầng immutable, deploy và quản lý function mà bạn không phải nghĩ tới server chút nào.

Vài điểm then chốt dễ bị bỏ sót khiến mô hình FaaS khác biệt với mọi lựa chọn orchestration khác:

- **Bạn tập trung vào code, không phải phần cứng**: Mục tiêu của serverless là bạn hoàn toàn không phải nghĩ tới phần cứng. Dù trigger kích hoạt 1.000 lần mỗi giây hay một lần mỗi năm, việc quản lý server, cluster, auto scaling và auto healing cần để xử lý tải đó hoàn toàn do serverless provider lo.
- **Bạn tập trung vào code, không phải OS**: Deployment package chỉ gồm code ứng dụng. Đáng chú ý, nó *không* gồm gì về OS hay công cụ khác. Việc chạy, bảo mật và cập nhật OS hoàn toàn do serverless provider lo.
- **Bạn còn nhanh hơn nữa**: Trong khi chu trình build-và-deploy mất 5–30 phút với VM và 1–5 phút với container, với serverless chu trình đó có thể chưa tới một phút.
- **Bạn còn hiệu quả hơn nữa**: Serverless có thể dùng tài nguyên tính toán còn hiệu quả hơn container. Thay vì scheduling các ứng dụng chạy lâu dài, bạn scheduling các function chạy ngắn, có thể di chuyển quanh cluster cực nhanh tới bất kỳ server nào còn dư tài nguyên. Tuy lợi ích này phần lớn thuộc về cloud provider, họ cũng chuyển một phần tiết kiệm chi phí tới người dùng cuối, cung cấp serverless với giá thấp đến khó tin.[4]
- **Giá scale hoàn hảo theo mức dùng**: Với các cách orchestration khác, bạn thường trả theo giờ để thuê phần cứng cần dùng, dù phần cứng đó ngồi không hoàn toàn, còn với FaaS, giá scale hoàn hảo theo mức dùng, nên bạn trả nhiều hơn nếu dùng nhiều, trả ít hơn nếu dùng ít, và không trả gì nếu không dùng (gọi là *scale to zero*). Hơn nữa, với FaaS, tối ưu hiệu năng tương quan gần như 1:1 với giảm chi phí. Nếu làm code chạy nhanh hơn 10%, chi phí của bạn giảm khoảng 10%. Với các công cụ orchestration khác, giá không scale ở độ chi tiết như vậy.

Tuy FaaS có lợi ích lớn, nó cũng có hạn chế:

- **Giới hạn kích thước**: Kích thước deployment package, payload của event và payload của response thường có giới hạn.
- **Giới hạn thời gian**: Thường có thời gian chạy tối đa cho function (ví dụ 15 phút với AWS Lambda).
- **Dung lượng đĩa**: Thường bạn chỉ có ít dung lượng lưu trữ local, và nó thường là ephemeral, nên bạn không lưu được gì lâu dài trên đó.
- **Hiệu năng**: Vì server bị giấu khỏi bạn, bạn ít kiểm soát được phần cứng đang dùng, khiến performance tuning có thể khó.
- **Debugging**: Thường bạn không kết nối trực tiếp tới server được (ví dụ qua SSH), khiến debug có thể khó.
- **Cold start**: Serverless thường vật lộn với *cold start*: ở lần chạy đầu, lần chạy đầu sau một thời gian rảnh, hoặc lần chạy đầu sau một đợt traffic tăng mạnh, serverless provider cần tải và khởi động deployment package của bạn. Việc này có thể thêm tới vài giây overhead. Với một số trường hợp sử dụng, như phản hồi request HTTP trực tiếp, thế là chậm không chấp nhận được.
- **Kết nối lâu dài**: Các trường hợp sử dụng như database connection pool và WebSocket thường phức tạp hơn với FaaS. Ví dụ, với AWS Lambda, nếu muốn database connection pool, bạn phải dùng một service riêng gọi là [Amazon RDS Proxy](https://oreil.ly/18z3F).

Mô hình FaaS của serverless lần đầu nổi lên năm 2015 khi AWS Lambda ra mắt. Nó nhanh chóng phổ biến, và từ đó, các cloud provider khác cũng ra mắt dịch vụ FaaS riêng, như Google Cloud Functions và Azure serverless ([danh sách đầy đủ](https://oreil.ly/5ojNG)). Thực tế, serverless phổ biến đến mức ngày nay thuật ngữ này được áp dụng không chỉ cho FaaS mà cả các mô hình khác:

- **Serverless container**: Một số cloud provider cho phép bạn chạy container mà không phải quản lý server hay cluster bên dưới. Ví dụ, AWS Fargate cho bạn dùng Amazon EKS hoặc Amazon ECS mà không phải tự quản lý control plane hay worker node. Kết hợp container với serverless giúp khắc phục một số hạn chế của FaaS; ví dụ bạn có thể có container chạy lâu dài, giảm thiểu vấn đề cold start và kết nối lâu dài. Container cũng cho bạn tính khả chuyển cao hơn FaaS, vì FaaS phụ thuộc deployment package đặc thù của provider. Tuy nhiên, container thường lớn hơn, và công cụ container orchestration có xu hướng scale và deploy chậm hơn, nên bạn mất một phần lợi ích về tốc độ, và container chạy lâu dài làm mất lợi ích scale-to-zero.
- **Serverless database**: Thuật ngữ "serverless" giờ cũng được áp dụng cho database, như Amazon Aurora Serverless. Trong trường hợp này, thuật ngữ thường ngụ ý hai điều. Thứ nhất, bạn dùng các database này mà không phải lo chạy hay quản lý server, ổ cứng, v.v. bên dưới. Thứ hai, các database này thường scale to zero khi không dùng, nên bạn không phải trả theo giờ để chạy server khi database rảnh (tuy nhiên bạn vẫn trả cho lưu trữ dữ liệu).

Để cảm nhận serverless, hãy thử cách tiếp cận có lẽ phổ biến nhất, là FaaS dùng AWS Lambda. Trước tiên, bạn sẽ deploy một Lambda function có thể trả về "Hello, World!", và thứ hai, bạn sẽ deploy một Lambda function URL để trigger Lambda function khi có request HTTP đến.

### Ví dụ: Deploy serverless function bằng AWS Lambda

Repo code mẫu của sách có module tên `lambda` trong thư mục *ch3/tofu/modules/lambda* có thể làm những việc sau:

- Zip thư mục bạn chỉ định thành deployment package
- Upload deployment package thành một AWS Lambda function
- Cấu hình nhiều thiết lập cho Lambda function, như bộ nhớ, CPU và biến môi trường

Để dùng module `lambda`, tạo thư mục *live/lambda-sample* làm root module:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch3/tofu/live/lambda-sample
$ cd ch3/tofu/live/lambda-sample
```

Trong thư mục đó, tạo *main.tf* với nội dung như Ví dụ 3-33.

**Ví dụ 3-33. Dùng module `lambda` (**[***ch3/tofu/live/lambda-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/lambda-sample/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "function" {
  source  = "brikis98/devops/book//modules/lambda"
  version = "1.0.0"

  name        = "lambda-sample"  ❶
  src_dir     = "${path.module}/src"  ❷
  runtime     = "nodejs20.x"  ❸
  handler     = "index.handler"  ❹
  memory_size = 128  ❺
  timeout     = 5  ❻

  environment_variables = {  ❼
    NODE_ENV = "production"
  }
}
```

Code này đặt các tham số sau:

❶ `name`: Tên dùng cho Lambda function và mọi resource khác.

❷ `src_dir`: Thư mục chứa code cho Lambda function. Module `lambda` sẽ zip thư mục này thành deployment package. Ví dụ 3-34 cho thấy nội dung thư mục.

❸ `runtime`: Runtime function này dùng. AWS Lambda hỗ trợ nhiều runtime, gồm Node.js, Python, Java, Ruby và .NET.

❹ `handler`: *Handler*, hay entry point, để gọi function của bạn. Định dạng là `<FILE>.<FUNCTION>`, trong đó `<FILE>` là file trong deployment package và `<FUNCTION>` là tên function cần gọi trong file đó. Lambda sẽ truyền cho function này thông tin event. Code trên đặt handler là function `handler` trong *index.js*, xem Ví dụ 3-34.

❺ `memory_size`: Lượng bộ nhớ cấp cho Lambda function. Thêm bộ nhớ cũng tăng tương ứng lượng CPU khả dụng, cũng như chi phí chạy function.

❻ `timeout`: Thời gian tối đa Lambda function được chạy. Giới hạn timeout là 15 phút.

❼ `environment_variables`: Biến môi trường cần đặt cho function. Code trên đặt biến `NODE_ENV` thành `production` để báo cho ứng dụng Node.js và mọi dependency chạy ở production mode.

Tạo thư mục *lambda-sample/src*, và bên trong tạo file *index.js* định nghĩa handler, như Ví dụ 3-34.

**Ví dụ 3-34. Code handler trong index.js (**[***ch3/tofu/live/lambda-sample/src/index.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/lambda-sample/src/index.js)**)**

```javascript
exports.handler = (event, context, callback) => {
  callback(null, {statusCode: 200, body: "Hello, World!"});
};
```

Như bạn thấy, function nhận object `event` làm input rồi dùng `callback` để trả về response, là 200 OK với text `Hello, World!` Deploy module `lambda-sample` theo cách thông thường:

```bash
$ tofu init
$ tofu apply
```

Lệnh `apply` sẽ hoàn tất chỉ sau vài giây; Lambda nhanh! Để xem nó có hoạt động không, mở [Lambda console](https://oreil.ly/rjYKD) trong trình duyệt, bấm vào function tên `sample-app-lambda`, bạn sẽ thấy code handler của mình, như Hình 3-4.

![Hình 3-4. Lambda console hiển thị function vừa tạo](images/03-how-to-manage-your-apps-by-using-orchestration-tools/fig-04.png)

*Hình 3-4. Lambda console hiển thị function vừa tạo*

Hiện tại, function chưa có trigger nào, nên nó chưa thực sự làm gì. Bạn có thể trigger thủ công bằng cách bấm nút Test. Console sẽ bật ra một hộp để bạn nhập dữ liệu test dạng JSON gửi cho function làm object `event`; cứ để mọi thứ ở giá trị mặc định và bấm nút Invoke. Thao tác đó sẽ chạy function và hiển thị log output tương tự Hình 3-5.

![Hình 3-5. Output khi trigger thủ công Lambda function bằng một test event](images/03-how-to-manage-your-apps-by-using-orchestration-tools/fig-05.png)

*Hình 3-5. Output khi trigger thủ công Lambda function bằng một test event*

Như bạn thấy, function đã chạy và trả về đúng 200 OK và `Hello, World!` như mong đợi. Trigger thủ công Lambda function rất tốt cho học tập và test, nhưng ngoài thực tế, nếu muốn xây serverless web app, bạn cần trigger function bằng request HTTP, như mô tả tiếp theo.

### Ví dụ: Tạo Lambda function URL

Bạn có thể cấu hình AWS để trigger một Lambda function mỗi khi nhận request HTTP(S) bằng cách tạo Lambda function URL. Ví dụ 3-35 cho thấy cách cập nhật module `lambda-sample` để tạo Lambda function URL.

**Ví dụ 3-35. Tạo Lambda function URL (**[***ch3/tofu/live/lambda-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/lambda-sample/main.tf)**)**

```hcl
module "function" {
  source  = "brikis98/devops/book//modules/lambda"
  version = "1.0.0"

  # ... (other params omitted) ...

  create_url = true
}
```

Đặt `create_url` thành `true` báo cho module `lambda` tạo Lambda function URL. Bạn cũng nên thêm function URL làm output variable trong file mới tên *outputs.tf*, như Ví dụ 3-36.

**Ví dụ 3-36. Output variable (**[***ch3/tofu/live/lambda-sample/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/lambda-sample/outputs.tf)**)**

```hcl
output "function_url" {
  description = "The URL of the Lambda function"
  value       = module.function.function_url
}
```

Deploy các cập nhật:

```bash
$ tofu init
$ tofu apply
```

Khi `apply` hoàn tất, bạn sẽ thấy output `function_url`:

```text
Outputs:

function_url = "https://omhowbrsutqjt.lambda-url.us-east-2.on.aws/"
```

Mở URL này, bạn sẽ thấy `Hello, World!` Chúc mừng, một Lambda function URL giờ đang route request HTTP tới Lambda function của bạn! AWS sẽ tự động scale Lambda function lên xuống theo tải, gồm scale to zero khi không có tải.

### Ví dụ: Rollout bản cập nhật bằng AWS Lambda

Mặc định, AWS Lambda hỗ trợ native một mô hình deployment gần như tức thì. Nghĩa là, nếu bạn upload deployment package mới, mọi request mới sẽ bắt đầu thực thi code trong package đó gần như ngay lập tức. Ví dụ, thử cập nhật *lambda-sample/src/index.js* để trả về `Fundamentals of DevOps!` thay vì `Hello, World!`, như Ví dụ 3-37.

**Ví dụ 3-37. Cập nhật text phản hồi (**[***ch3/tofu/live/lambda-sample/src/index.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch3/tofu/live/lambda-sample/src/index.js)**)**

```javascript
exports.handler = (event, context, callback) => {
  callback(null, {statusCode: 200, body: "Fundamentals of DevOps!"});
};
```

Chạy lại `apply` để deploy các thay đổi này:

```bash
$ tofu apply
```

Lệnh này hoàn tất sau vài giây, và nếu thử lại URL `function_url`, bạn sẽ thấy `Fundamentals of DevOps!` ngay. Vậy một lần nữa, deployment với Lambda rất nhanh!

> **Tự tay thực hành**
>
> Để tránh đưa vào quá nhiều công cụ mới, chương này dùng OpenTofu để deploy Lambda function. Cách này rất phù hợp cho function dùng cho background job, xử lý event và web app đơn giản, nhưng tôi không khuyên dùng cho web app phức tạp hơn (nhiều function và endpoint HTTP), vì code có thể dài dòng, và không có cách dễ để test ở local (nhất là phần HTTP). Với serverless web app, bạn có thể muốn thử các công cụ như Serverless Framework hoặc AWS Serverless Application Model (SAM) ([danh sách đầy đủ](https://oreil.ly/H3RcF)).

Khi thử nghiệm xong với code serverless, chạy `tofu destroy` để undeploy toàn bộ hạ tầng.

## So sánh các lựa chọn Orchestration

Giờ bạn đã thấy các cách orchestration phổ biến nhất: server orchestration, VM orchestration, container orchestration và serverless orchestration. Bảng 3-1 cho thấy các cách này so với nhau về khả năng giải các bài toán orchestration cốt lõi giới thiệu ở đầu chương.

> **Nén có mất mát**
>
> Các bảng trong mục này cho thấy bạn nên kỳ vọng gì ở các công cụ *điển hình* trong mỗi nhóm orchestration. Nhưng vì mỗi nhóm có hàng chục công cụ, nén quá nhiều thông tin vào một bảng nghĩa là chắc chắn một phần thông tin bị mất.

**Bảng 3-1. So sánh các cách orchestration theo các bài toán orchestration cốt lõi**

| **Bài toán** | **Server orchestration** | **VM orchestration** | **Container orchestration** | **Serverless orchestration** |
|---|---|---|---|---|
| Deployment | **Tốt** Ví dụ Ansible rolling deployment | **Tốt** Ví dụ ASG rolling deployment | **Xuất sắc** Ví dụ K8S rolling, canary, blue-green (**a**) | **Xuất sắc** Ví dụ [Lambda blue-green, canary, traffic shifting](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/automating-updates-to-serverless-apps.html) |
| Scheduling | **Kém** Scheduling thủ công, trả tiền theo server | **Trung bình** Ví dụ ASG scheduler, trả theo VM | **Tốt** Ví dụ K8S scheduler, trả theo server | **Xuất sắc** Ví dụ Lambda scheduler, trả theo thời gian thực thi |
| Rollback | **Kém** Không rollback được với hạ tầng mutable | **Xuất sắc** Rollback về phiên bản immutable trước | **Xuất sắc** Rollback về phiên bản immutable trước | **Xuất sắc** Rollback về phiên bản immutable trước |
| Auto scaling | **Kém** Scale thủ công | **Tốt** Ví dụ [ASG auto scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/scaling-overview.html) | **Tốt** Ví dụ [K8S auto scaling](https://kubernetes.io/docs/concepts/workloads/autoscaling) | **Xuất sắc** Được làm sẵn cho bạn (**b**), scale về 0 |
| Auto healing | **Kém** Healing thủ công | **Tốt** Ví dụ [ASG health check](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-health-checks.html) | **Tốt** Ví dụ [K8S probe](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes) | **Xuất sắc** Được làm sẵn cho bạn |
| Cấu hình | **Tốt** Ví dụ biến, role, template của Ansible | **Trung bình** Ví dụ OpenTofu module expose biến | **Xuất sắc** Ví dụ [K8S ConfigMap](https://kubernetes.io/docs/concepts/configuration/configmap) | **Xuất sắc** Ví dụ Lambda với [SSM Parameter Store](https://docs.aws.amazon.com/systems-manager/latest/userguide/ps-integration-lambda-extensions.html) |
| Quản lý secret | **Tốt** Ví dụ [Ansible vault](https://docs.ansible.com/ansible/latest/vault_guide/index.html) | **Trung bình** Ví dụ đọc từ secret store khi boot | **Xuất sắc** Ví dụ [K8S Secret](https://kubernetes.io/docs/concepts/configuration/secret) | **Xuất sắc** Ví dụ Lambda với [AWS Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/retrieving-secrets_lambda.html) |
| Load balancing | **Trung bình** Ví dụ deploy nginx | **Xuất sắc** Ví dụ ALB | **Xuất sắc** Ví dụ K8S Service | **Xuất sắc** Ví dụ Lambda URL |
| Giao tiếp giữa service | **Kém** Quản lý thủ công | **Trung bình** Ví dụ dùng ALB với ASG | **Xuất sắc** Ví dụ K8S Service | **Xuất sắc** Ví dụ Lambda [Invoke](https://docs.aws.amazon.com/lambda/latest/dg/lambda-invocation.html) |
| Quản lý đĩa | **Kém** Quản lý ổ cứng thủ công | **Trung bình** Ví dụ ASG [EBS volume](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volumes.html) (**c**) | **Xuất sắc** Ví dụ [K8S volume](https://kubernetes.io/docs/concepts/storage/volumes) và [persistent volume](https://kubernetes.io/docs/concepts/storage/persistent-volumes) | **Kém** Ví dụ filesystem của Lambda là read-only |

**a** Kubernetes Deployment hỗ trợ rolling và canary. Các công cụ như [Argo Rollouts](https://oreil.ly/0KniX) cung cấp blue-green.

**b** Điều này đúng ở một mức độ. Bạn có thể phải [cấu hình kiểm soát concurrency](https://oreil.ly/DwRtL) để tránh bị throttle.

**c** Nếu muốn persistent volume cho ASG, bạn phải tự chuyển volume sang instance mới trong lúc deployment.

Từ bảng này, có thể thấy rõ vì sao container orchestration (đặc biệt Kubernetes) và serverless orchestration (đặc biệt AWS Lambda) được hào hứng đến vậy: chúng giải sẵn rất nhiều bài toán orchestration cốt lõi cho bạn! Tuy nhiên, các bài toán orchestration cốt lõi không phải toàn bộ bức tranh. Chúng định nghĩa công cụ orchestration nên làm *cái gì* (functional requirement), chứ không phải làm *tốt tới đâu* (nonfunctional requirement). Bảng 3-2 so sánh các công cụ orchestration theo một số nonfunctional requirement then chốt.

**Bảng 3-2. So sánh các cách orchestration theo nonfunctional requirement**

| **Khía cạnh** | **Server orchestration** | **VM orchestration** | **Container orchestration** | **Serverless orchestration** |
|---|---|---|---|---|
| Tốc độ deployment | **Kém** 5–60 phút | **Trung bình** 5–30 phút | **Tốt** 1–5 phút | **Xuất sắc** 1 phút |
| Bảo trì | **Trung bình** Ví dụ bảo trì app server, Chef server | **Tốt** Ví dụ bảo trì server, VM | **Kém** Ví dụ bảo trì server, K8S cluster, container | **Xuất sắc** Ví dụ bảo trì ứng dụng |
| Dev/prod parity | **Kém** Ví dụ hiếm khi dùng Ansible ở dev | **Kém** Ví dụ không chạy được AWS ASG ở dev | **Xuất sắc** Ví dụ chạy Docker và K8S ở dev là phổ biến | **Xuất sắc** Ví dụ chạy serverless ở dev là phổ biến |
| Độ trưởng thành | **Tốt** Cách lâu đời nhất, phần lớn open source | **Trung bình** Cách lâu đời thứ hai, phần lớn proprietary | **Tốt** Cách mới hơn, phần lớn open source | **Kém** Cách mới nhất, phần lớn proprietary |
| Debugging | **Tốt** Truy cập được server, abstraction đơn giản, mutable | **Xuất sắc** Truy cập được server, abstraction đơn giản, immutable | **Trung bình** Truy cập được server, abstraction phức tạp, immutable | **Kém** Không truy cập được server, abstraction phức tạp, immutable |
| Performance tuning | **Xuất sắc** Kiểm soát phần cứng | **Tốt** Kiểm soát phần cứng, noisy neighbor (**a**) | **Trung bình** Kiểm soát phần cứng, noisy neighbor nặng hơn | **Kém** Không kiểm soát phần cứng, noisy neighbor nặng hơn, cold start |
| Dễ học | **Tốt** | **Tốt** | **Kém** | **Xuất sắc** |
| Tác vụ chạy lâu | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Kém** |

**a** Trong vấn đề *noisy neighbor*, nhiều ứng dụng trên cùng một server vật lý gây vấn đề hiệu năng lẫn nhau.

Tuy container orchestration và serverless orchestration rõ ràng thắng khi so thuần về chức năng, bức tranh không rõ ràng như vậy khi xét nonfunctional requirement. Tôi đã thấy các công ty dùng công cụ container orchestration như Kubernetes vật lộn với bảo trì, debugging, performance tuning và độ dễ học (ví dụ xem câu chuyện từ [Crafting Code](https://oreil.ly/3-qeO), [Basecamp](https://oreil.ly/W2OIG) và [trivago](https://oreil.ly/Cnw08)). Tôi cũng thấy các công ty dùng công cụ serverless orchestration như AWS Lambda vật lộn với debugging, performance tuning, tác vụ chạy lâu và sự thiếu trưởng thành nói chung (ví dụ xem câu chuyện từ [Knock](https://oreil.ly/ARf21), [Prismatic](https://oreil.ly/Twm5w), và cả [team Prime Video của chính Amazon](https://oreil.ly/zbVCg)). Hãy ghi nhớ những câu chuyện này khi chọn công cụ orchestration cho công ty mình, và dùng Bảng 3-1, 3-2 để chọn đúng công cụ cho công việc.

## Kết luận

Giờ bạn đã biết cách deploy và quản lý ứng dụng theo cách đáp ứng sát hơn các đòi hỏi của production, gồm dùng nhiều replica để tránh single point of failure, deploy load balancer để phân phối traffic giữa các replica, và dùng deployment strategy để rollout bản cập nhật cho các replica mà không có downtime. Bạn đã thấy nhiều cách orchestration để xử lý tất cả những việc này, tóm lại trong bốn điểm cốt lõi của chương:

- Server orchestration là cách tiếp cận cũ, theo hạ tầng mutable, dùng một tập server cố định mà bạn bảo trì và cập nhật tại chỗ.
- VM orchestration là cách tiếp cận theo hạ tầng immutable, deploy và quản lý VM image trên các server ảo hóa.
- Container orchestration là cách tiếp cận theo hạ tầng immutable, deploy và quản lý container image trên một cluster server.
- Serverless orchestration là cách tiếp cận theo hạ tầng immutable, deploy và quản lý function mà bạn không phải nghĩ tới server chút nào.

Khi làm qua vài chương đầu của cuốn sách, bạn đã viết và thực thi rất nhiều code, gồm Node.js, Ansible, OpenTofu, Docker và YAML. Cho tới giờ, bạn làm việc trên toàn bộ code này một mình, nhưng ngoài thực tế, nhiều khả năng bạn phải làm việc trên code cùng một team developer. Làm sao cộng tác trên code theo team mà không liên tục ghi đè thay đổi của nhau? Làm sao giảm thiểu bug và sự cố? Làm sao đóng gói và deploy thay đổi đều đặn? Những câu hỏi này là trọng tâm của Chương 4.

**Chú thích**

[1] Như đã đề cập ở Chương 2, deploy và quản lý server (phần cứng) không phải là việc công cụ configuration management được thiết kế để làm, nhưng cho học tập và test thì Ansible đủ tốt. Lưu ý rằng cách bạn dùng Ansible để deploy nhiều EC2 instance trong mục này nhằm minh họa server orchestration ở dạng phổ biến nhất, với một tập server cố định, và *không* phải cách idiomatic để chạy nhiều server trên cloud; bạn sẽ thấy cách idiomatic hơn ở "VM Orchestration".

[2] Đây là một trong những động lực ban đầu của container orchestration. Với server orchestration và VM orchestration, nơi mỗi ứng dụng có cluster server riêng, bạn phải provision đủ server trong mỗi cluster để xử lý tải đỉnh, nhưng khi tải không ở đỉnh, tức phần lớn thời gian, phần lớn server ngồi không. Container cho phép các công ty lớn như Google dùng server hiệu quả hơn bằng cách coi chúng như một pool tài nguyên lớn, chạy nhiều container trên mỗi server, và di chuyển container khi cần.

[3] Kubernetes cũng hỗ trợ các loại Service khác. Xem [tài liệu](https://oreil.ly/DoO3B) để biết chi tiết.

[4] Ví dụ, tính đến năm 2025, [giá Lambda](https://oreil.ly/CdqqY) là 0,0000166667 USD cho mỗi GB-giây thực thi. Để dễ hình dung, một ứng dụng xử lý 10 triệu request mỗi tháng có thể chỉ tốn chưa đến 10 USD/tháng, tùy thời gian thực thi và lượng bộ nhớ dùng.
