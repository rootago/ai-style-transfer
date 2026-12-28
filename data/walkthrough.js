const walkthrough = {
 "codeorder": {
  "source": "train_trackA.py :: train_one（第 81–85 行）",
  "lines": [
   [
    81,
    "def train_one(name, cfg, dataset, checkpoint, device):",
    "每个配置单独建模",
    false
   ],
   [
    82,
    "    seed = cfg[\"seed\"]",
    "同组模型共用种子",
    false
   ],
   [
    83,
    "    torch.manual_seed(seed)",
    "控制权重初始化",
    false
   ],
   [
    84,
    "    model = build_stylizer(name, **cfg[\"model\"]).to(device)",
    "选择生成器和训练目标",
    false
   ],
   [
    85,
    "    batch_generator = torch.Generator().manual_seed(seed + SPLIT_SEEDS[\"train\"])",
    "批序固定",
    false
   ]
  ]
 },
 "code1": {
  "source": "models/__init__.py :: ConditionalUNet.forward（第 85–96 行）",
  "lines": [
   [
    85,
    0,
    "cVAE 和 cGAN 取 r=t=0",
    false
   ],
   [
    86,
    1,
    "每图两时刻、四个频率",
    false
   ],
   [
    87,
    2,
    "正弦与余弦各占八列",
    false
   ],
   [
    88,
    3,
    "两种画风各占一列",
    false
   ],
   [
    89,
    4,
    "18 维映射到 128 维",
    false
   ],
   [
    90,
    5,
    "六通道重排为 24 通道",
    false
   ],
   [
    91,
    6,
    "跳连保留 32×64×64",
    false
   ],
   [
    92,
    7,
    "跳连保留 64×32×32",
    false
   ],
   [
    93,
    8,
    "中间层为 96×16×16",
    false
   ],
   [
    94,
    "    h = self.decoder2(torch.cat((F.interpolate(h, scale_factor=2), skip2), dim=1), condition)",
    "拼接第二层特征",
    false
   ],
   [
    95,
    "    h = self.decoder1(torch.cat((F.interpolate(h, scale_factor=2), skip1), dim=1), condition)",
    "拼接第一层特征",
    false
   ],
   [
    96,
    "    return F.pixel_shuffle(self.out(h), 2)",
    "还原三通道图像",
    false
   ]
  ]
 },
 "codevae": {
  "source": "models/__init__.py :: Stylizer.training_loss（第 178–188 行）",
  "lines": [
   [
    178,
    "def training_loss(self, content, target, style):",
    "返回损失和日志",
    false
   ],
   [
    179,
    "    name = self.name",
    "选择训练目标",
    false
   ],
   [
    180,
    "    if name == \"cvae\":",
    "仅训练时读取目标图",
    false
   ],
   [
    181,
    "        mu, log_variance = self.posterior(target, content, style)",
    "各为 B×3×8×8",
    false
   ],
   [
    182,
    "        latent = mu + (log_variance * 0.5).exp() * torch.randn_like(mu)",
    "标准差乘标准高斯噪声",
    true
   ],
   [
    183,
    "        output = self.one_step(F.interpolate(latent, size=content.shape[-2:]), content, style)",
    "放大至 128×128",
    false
   ],
   [
    184,
    "        variance = 0.1 ** 2",
    "固定观测方差",
    false
   ],
   [
    185,
    "        nll = ((output - target).square() / variance + log(2 * pi * variance)).mean() * 0.5",
    "高斯负对数似然",
    false
   ],
   [
    186,
    "        kl = (-1 - log_variance + mu.square() + log_variance.exp()).flatten(1).sum(1) * 0.5",
    "逐图累加 KL",
    false
   ],
   [
    187,
    "        normalized_kl = kl.mean() / target[0].numel()",
    "除以 49152",
    true
   ],
   [
    188,
    "        return nll + normalized_kl, {\"nll_per_pixel_channel\": nll.detach(), \"kl_per_pixel_channel\": normalized_kl.detach()}",
    "仅日志断开梯度",
    true
   ]
  ]
 },
 "code2": {
  "source": "train_trackA.py :: gan_step（第 63–78 行）",
  "lines": [
   [
    63,
    "def gan_step(model, optimizer_d, content, target, style):",
    "返回生成器损失",
    false
   ],
   [
    64,
    "    optimizer_d.zero_grad(set_to_none=True)",
    "清掉判别器梯度",
    false
   ],
   [
    65,
    "    output = model.one_step(torch.randn_like(target), content, style)",
    "同一张图用两次",
    false
   ],
   [
    66,
    "    discriminator = model.discriminator",
    "共用判别器",
    false
   ],
   [
    67,
    "    real = discriminator(target, content, style)",
    "真图标签为 1",
    false
   ],
   [
    68,
    "    fake = discriminator(output.detach(), content, style)",
    "阻断生成器梯度",
    true
   ],
   [
    69,
    "    loss_d = 0.5 * (F.softplus(-real).mean() + F.softplus(fake).mean())",
    "真假两项等权",
    false
   ],
   [
    70,
    "    loss_d.backward()",
    "更新判别器梯度",
    false
   ],
   [
    71,
    "    grad_d = torch.nn.utils.clip_grad_norm_(discriminator.parameters(), 10, error_if_nonfinite=True)",
    "裁剪前的范数",
    false
   ],
   [
    72,
    "    optimizer_d.step()",
    "更新判别器",
    false
   ],
   [
    73,
    "    discriminator.requires_grad_(False)",
    "固定判别器权重",
    false
   ],
   [
    74,
    "    adversarial = F.softplus(-discriminator(output, content, style)).mean()",
    "重算对抗项",
    true
   ],
   [
    75,
    "    mae = (output - target).abs().mean()",
    "逐像素配对误差",
    false
   ],
   [
    76,
    "    return adversarial + 30 * mae, {\"discriminator_loss\": loss_d.detach(),",
    "加 30 倍 L1",
    true
   ],
   [
    77,
    "                                    \"discriminator_grad_norm\": grad_d,",
    "记录梯度范数",
    false
   ],
   [
    78,
    "                                    \"generator_adversarial\": adversarial.detach(), \"l1\": mae.detach()}",
    "只返回日志值",
    false
   ]
  ]
 },
 "code3v": {
  "source": "models/__init__.py :: Stylizer.velocity（第 168–172 行）",
  "lines": [
   [
    168,
    "def velocity(self, z, content, style, r, t):",
    "图像和速度共用入口",
    false
   ],
   [
    169,
    "    output = self.generator(z, content, style, r, t)",
    "同一骨干预测图像或速度",
    false
   ],
   [
    170,
    "    if self.prediction == \"x\":",
    "图像预测分支",
    false
   ],
   [
    171,
    "        return (z - output) / plane(t.clamp_min(MIN_FLOW_TIME))",
    "下限 0.05，防除零",
    true
   ],
   [
    172,
    "    return output",
    "速度预测直接返回",
    false
   ]
  ]
 },
 "code3": {
  "source": "models/__init__.py :: Stylizer.training_loss（第 178–219 行）",
  "lines": [
   [
    178,
    "def training_loss(self, content, target, style):",
    "以下取 MeanFlow 分支",
    false
   ],
   [
    0
   ],
   [
    191,
    "    epsilon = torch.randn_like(target)",
    "与目标图同形",
    false
   ],
   [
    0
   ],
   [
    201,
    "    t = torch.rand(len(content), device=content.device, dtype=content.dtype)",
    "每张图抽一个时刻",
    false
   ],
   [
    202,
    "    t = MIN_FLOW_TIME + (1 - MIN_FLOW_TIME) * t",
    "下界为 0.05",
    false
   ],
   [
    203,
    "    v = epsilon - target",
    "条件路径的速度",
    false
   ],
   [
    204,
    "    z = (1 - plane(t)) * target + plane(t) * epsilon",
    "时刻 t 的图像",
    false
   ],
   [
    0
   ],
   [
    212,
    "    r = torch.minimum(torch.rand_like(t) * t, torch.nextafter(t, torch.zeros_like(t)))",
    "保证 r<t",
    false
   ],
   [
    213,
    "    diagonal = torch.rand_like(t) < self.diagonal_fraction",
    "抽取对角样本",
    false
   ],
   [
    214,
    "    r = torch.where(diagonal, t, r)",
    "对角样本取 r=t",
    false
   ],
   [
    216,
    "    field = self.field(content, style)",
    "固定照片与画风",
    false
   ],
   [
    217,
    "    output, tangent = derivative(field, z, r, t, v)",
    "沿 (v, 0, 1) 求全导数",
    true
   ],
   [
    218,
    "    target_u = (v - plane(t - r) * tangent).detach()",
    "目标不反传",
    true
   ],
   [
    219,
    "    return F.mse_loss(output, target_u), {\"diagonal_fraction\": diagonal.float().mean()}",
    "速度误差",
    false
   ]
  ]
 },
 "code4": {
  "source": "models/normalizing_flow.py :: AffineCoupling.forward（第 22–34 行）　上下文 10–34 行",
  "lines": [
   [
    10,
    "class AffineCoupling(nn.Module):",
    "仿射耦合层",
    false
   ],
   [
    0
   ],
   [
    22,
    "    def forward(self, value, condition, inverse=False):",
    "正逆共用参数",
    false
   ],
   [
    23,
    "        first, second = value.chunk(2, dim=1)",
    "按通道等分",
    false
   ],
   [
    24,
    "        kept, changed = (second, first) if self.swap else (first, second)",
    "相邻层轮换两半",
    false
   ],
   [
    25,
    "        shift, raw_scale = self.conditioner(torch.cat((kept, condition), dim=1)).chunk(2, dim=1)",
    "预测位移和尺度",
    false
   ],
   [
    27,
    "        log_scale = 1.25 * (raw_scale / 1.25).tanh()",
    "限制对数尺度",
    false
   ],
   [
    28,
    "        if inverse:",
    "采样时求逆",
    false
   ],
   [
    29,
    "            changed = (changed - shift) * (-log_scale).exp()",
    "先减位移再除尺度",
    false
   ],
   [
    30,
    "            log_scale = -log_scale",
    "行列式取倒数",
    false
   ],
   [
    31,
    "        else:",
    "训练时编码",
    false
   ],
   [
    32,
    "            changed = changed * log_scale.exp() + shift",
    "先缩放再平移",
    false
   ],
   [
    33,
    "        output = torch.cat((changed, kept) if self.swap else (kept, changed), dim=1)",
    "恢复通道顺序",
    false
   ],
   [
    34,
    "        return output, log_scale.flatten(1).sum(dim=1)",
    "每图一个对数行列式",
    false
   ]
  ]
 },
 "code5": {
  "source": "run_trackB_pretrained.py :: latent_adain（第 149–156 行）",
  "lines": [
   [
    149,
    0,
    "用系数 alpha 控制画风",
    false
   ],
   [
    150,
    1,
    "内容图取后验众数",
    false
   ],
   [
    151,
    2,
    "参考画也不随机采样",
    false
   ],
   [
    152,
    3,
    "仅统计高、宽两个维度",
    false
   ],
   [
    153,
    4,
    "防止常数通道除零",
    false
   ],
   [
    154,
    5,
    "参考通道的标准差",
    false
   ],
   [
    155,
    6,
    "换成参考画的均值和尺度",
    false
   ],
   [
    156,
    7,
    "在潜空间插值后解码",
    false
   ]
  ]
 },
 "codeddim": {
  "source": "models/__init__.py :: Stylizer.sample_ddim（第 233–247 行）",
  "lines": [
   [
    233,
    "def sample_ddim(self, content, style, epsilon, nfe, return_states):",
    "每步调用一次网络",
    false
   ],
   [
    234,
    "    alpha = self.alpha_bar[self.ddim_start]",
    "查第 843 步",
    false
   ],
   [
    235,
    "    z = alpha.sqrt() * content + (1 - alpha).sqrt() * epsilon",
    "给原图加噪",
    false
   ],
   [
    236,
    "    states = [z] if return_states else []",
    "保留初始状态",
    false
   ],
   [
    237,
    "    indices = [round(self.ddim_start * (nfe - k) / nfe) for k in range(nfe + 1)]",
    "取到 0 的整数节点",
    false
   ],
   [
    238,
    "    denominator = len(self.alpha_bar) - 1",
    "共 1000 步",
    false
   ],
   [
    239,
    "    for current, following in zip(indices, indices[1:]):",
    "相邻采样节点",
    false
   ],
   [
    240,
    "        t = content.new_full((len(content),), current / denominator)",
    "时间归一化为批向量",
    false
   ],
   [
    241,
    "        predicted_epsilon = self.generator(z, content, style, t, t)",
    "预测噪声",
    false
   ],
   [
    242,
    "        alpha, alpha_next = self.alpha_bar[current], self.alpha_bar[following]",
    "两步信号系数",
    false
   ],
   [
    243,
    "        x0 = (z - (1 - alpha).sqrt() * predicted_epsilon) / alpha.sqrt()",
    "估计干净图",
    true
   ],
   [
    244,
    "        z = alpha_next.sqrt() * x0 + (1 - alpha_next).sqrt() * predicted_epsilon",
    "复用同一噪声",
    true
   ],
   [
    245,
    "        if return_states:",
    "按需保留轨迹",
    false
   ],
   [
    246,
    "            states.append(z)",
    "记录落点",
    false
   ],
   [
    247,
    "    return z.clamp(-1, 1), states",
    "裁剪后返回",
    false
   ]
  ]
 },
 "codefm": {
  "source": "models/__init__.py :: Stylizer.sample_flow（第 249–262 行）",
  "lines": [
   [
    249,
    "def sample_flow(self, content, style, epsilon, nfe, return_states):",
    "与 MeanFlow 共用循环",
    false
   ],
   [
    250,
    "    z = (1 - self.start_time) * content + self.start_time * epsilon",
    "起点为 0.2c 加 0.8 倍噪声",
    false
   ],
   [
    251,
    "    states = [z] if return_states else []",
    "记录起点",
    false
   ],
   [
    252,
    "    step = self.start_time / nfe",
    "正步长",
    false
   ],
   [
    253,
    "    for k in range(nfe):",
    "每段求一次速度",
    false
   ],
   [
    254,
    "        t = content.new_full((len(content),), self.start_time - step * k)",
    "当前时刻",
    false
   ],
   [
    255,
    "        if self.name == \"flow_matching\" or self.diagonal_fraction == 1:",
    "FM 取瞬时速度",
    false
   ],
   [
    256,
    "            r = t",
    "两时刻相等",
    false
   ],
   [
    257,
    "        else:",
    "跨区间预测",
    false
   ],
   [
    258,
    "            r = content.new_full((len(content),), max(self.start_time - step * (k + 1), 0))",
    "区间左端点",
    false
   ],
   [
    259,
    "        z = z - step * self.velocity(z, content, style, r, t)",
    "逆时间推进",
    true
   ],
   [
    260,
    "        if return_states:",
    "按需保存",
    false
   ],
   [
    261,
    "            states.append(z)",
    "记录更新后的状态",
    false
   ],
   [
    262,
    "    return z.clamp(-1, 1), states",
    "返回图像及轨迹",
    false
   ]
  ]
 },
 "code6": {
  "source": "metrics.py :: trajectory_straightness（第 206–215 行）",
  "lines": [
   [
    206,
    0,
    "按批次逐图计算",
    false
   ],
   [
    0
   ],
   [
    208,
    1,
    "不足两个状态没有线段",
    false
   ],
   [
    209,
    2,
    "缺失值不计为零",
    false
   ],
   [
    210,
    3,
    "首尾状态用于计算弦长",
    false
   ],
   [
    211,
    4,
    "按采样顺序保留中间点",
    false
   ],
   [
    212,
    5,
    "累加段长",
    false
   ],
   [
    213,
    6,
    "首尾距离",
    false
   ],
   [
    214,
    7,
    "防止除零和舍入越界",
    false
   ],
   [
    215,
    8,
    "静止轨迹记为空值",
    false
   ]
  ]
 },
 "ext92": {
  "source": "results/paper_ext/experiment_a.py :: evaluate（第 63–77 行）",
  "lines": [
   [
    63,
    "def evaluate(k,seed,path=None):",
    "按模型和种子比较",
    false
   ],
   [
    64,
    " m,payload=checkpoint(k,seed) if not path else load_checkpoint(path,dev)",
    "恢复模型和配置",
    false
   ],
   [
    0
   ],
   [
    66,
    " if k=='normalizing_flow':cfgs=[('T',t) for t in (0,.2,.4,.6,.8,1)]",
    "六档温度",
    false
   ],
   [
    0
   ],
   [
    69,
    " def pred(c,s,e,a,n):",
    "温度分支中 n 即 T",
    false
   ],
   [
    70,
    "  if a=='T':return m.sample(c,s,e*n,1)[0]",
    "T=0 时潜变量全为零",
    true
   ],
   [
    0
   ],
   [
    74,
    " def score(c,x,s,e,photo):",
    "一批图共用一组配置",
    false
   ],
   [
    0
   ],
   [
    76,
    "  for a,n in cfgs:",
    "复用同一份高斯噪声",
    false
   ],
   [
    77,
    "   y=pred(c,s,e,a,n)",
    "仅改变缩放倍数",
    false
   ]
  ]
 },
 "ext92s": {
  "source": "models/normalizing_flow.py :: ConditionalRealNVP.sample（第 129–134 行）",
  "lines": [
   [
    129,
    "def sample(self, content, style, epsilon, nfe, return_states=False):",
    "一次完整逆变换",
    false
   ],
   [
    0
   ],
   [
    132,
    "    image, _ = self.decode(epsilon.flatten(1), content, style)",
    "每图展平为 49152 维",
    true
   ],
   [
    134,
    "    return image.clamp(-1, 1), []",
    "只在输出时裁剪",
    false
   ]
  ]
 },
 "ext92d": {
  "source": "models/normalizing_flow.py :: ConditionalRealNVP.decode（第 108–110 行）",
  "lines": [
   [
    108,
    "def decode(self, latent, content, style):",
    "按照片与画风解码",
    false
   ],
   [
    109,
    "    residual, logdet = self.generator.decode(latent, content, style)",
    "求逆得到图像残差",
    false
   ],
   [
    110,
    "    return residual + content, logdet",
    "加回原照片",
    true
   ]
  ]
 },
 "ext93": {
  "source": "results/paper_ext/experiment_a.py :: ode（第 44–61 行）",
  "lines": [
   [
    44,
    "def ode(m,c,s,e,n,heun):",
    "n 为网络调用预算",
    false
   ],
   [
    45,
    " z=.2*c+.8*e",
    "与欧拉法共用初值",
    false
   ],
   [
    46,
    " count=0",
    "累计调用次数",
    false
   ],
   [
    47,
    " def v(z,t):",
    "一次求值记一次调用",
    false
   ],
   [
    48,
    "  nonlocal count",
    "共享外层计数",
    false
   ],
   [
    49,
    "  count+=1",
    "预测与校正均计入",
    false
   ],
   [
    50,
    "  t=c.new_full((len(c),),t)",
    "批内共用时刻",
    false
   ],
   [
    51,
    "  return m.velocity(z,c,s,t,t)",
    "两时刻相同，取瞬时速度",
    false
   ],
   [
    52,
    " steps=(n+1)//2 if heun else n",
    "每段校正多用一次速度",
    false
   ],
   [
    53,
    " h=.8/steps",
    "起始时间为 0.8",
    false
   ],
   [
    54,
    " for i in range(steps):",
    "奇数次预算末段只做预测",
    false
   ],
   [
    55,
    "  t=.8-i*h",
    "沿时间反向积分",
    false
   ],
   [
    56,
    "  a=v(z,t)",
    "起点速度",
    false
   ],
   [
    57,
    "  y=z-h*a",
    "欧拉试算终点",
    false
   ],
   [
    58,
    "  if heun and count<n:y=z-h*.5*(a+v(y,max(0.,t-h)))",
    "两次调用时 t=0，低于 0.05",
    true
   ],
   [
    59,
    "  z=y",
    "校正后再推进",
    false
   ],
   [
    60,
    " assert count==n",
    "核对实际调用数",
    false
   ],
   [
    61,
    " return z.clamp(-1,1)",
    "返回图像",
    false
   ]
  ]
 },
 "ext93mid": {
  "source": "results/paper_ext/midpoint.py :: v（第 17–19 行）　上下文 9–24 行",
  "lines": [
   [
    9,
    "with torch.inference_mode():",
    "脚本入口，关闭梯度",
    false
   ],
   [
    0
   ],
   [
    11,
    " for seed in [7,17,27]:",
    "分别恢复三个种子",
    false
   ],
   [
    12,
    "  model,p=load_checkpoint(D.parent/f'checkpoints/seed{seed}/flow_matching.pt',torch.device('cpu'))",
    "读取 FM 权重",
    false
   ],
   [
    0
   ],
   [
    14,
    "  rng=torch.Generator().manual_seed(seed+300)",
    "固定测试噪声序列",
    false
   ],
   [
    15,
    "  for i,(c,x,s) in enumerate(DataLoader(data,batch_size=p['cfg']['eval_batch_size'])):",
    "按原测试顺序取批次",
    false
   ],
   [
    16,
    "   z=.2*c+.8*torch.randn(c.shape,generator=rng)",
    "三种方法共用起点",
    false
   ],
   [
    17,
    "   def v(y,t):",
    "以下固定两次调用",
    false
   ],
   [
    18,
    "    a=c.new_full((len(c),),t)",
    "批内共用时刻",
    false
   ],
   [
    19,
    "    return model.velocity(y,c,s,a,a)",
    "两时刻相同，取瞬时速度",
    false
   ],
   [
    20,
    "   u=v(z,.8)",
    "复用起点速度",
    false
   ],
   [
    21,
    "   w=v(z-.4*u,.4)",
    "试算半步后取中点速度",
    true
   ],
   [
    22,
    "   outputs={'Euler':z-.4*(u+w),'Midpoint':z-.8*w,'Heun':z-.4*(u+v(z-.8*u,0.))}",
    "Heun 取 t=0",
    true
   ],
   [
    23,
    "   for k,y in outputs.items():",
    "逐方法取图",
    false
   ],
   [
    24,
    "    scores=_ssim(unit(y),unit(x))",
    "像素还原至零到一",
    false
   ]
  ]
 },
 "ext94a": {
  "source": "results/paper_ext/experiment_a.py :: train.make.loss（第 22–37 行）　上下文 12–39 行",
  "lines": [
   [
    12,
    "def train():",
    "复用基线训练器",
    false
   ],
   [
    0
   ],
   [
    19,
    " def make(*args,**kwargs):",
    "替换模型构造入口",
    false
   ],
   [
    20,
    "  m=orig(*args,**kwargs)",
    "构建同一 cVAE",
    false
   ],
   [
    21,
    "  base=m.training_loss",
    "保存原负 ELBO 函数",
    false
   ],
   [
    22,
    "  def loss(c,x,s):",
    "接收照片、目标图和画风",
    false
   ],
   [
    23,
    "   buf=[]",
    "只存当前批次的输出",
    false
   ],
   [
    24,
    "   h=m.generator.register_forward_hook(lambda module,args,y:buf.append(y))",
    "保存激活及其梯度路径",
    true
   ],
   [
    25,
    "   value,details=base(c,x,s)",
    "前向时触发钩子",
    false
   ],
   [
    26,
    "   h.remove()",
    "同一批只取一次",
    false
   ],
   [
    27,
    "   def feat(img):",
    "同一套特征提取器",
    false
   ],
   [
    28,
    "    y=unit(img)",
    "映射到零到一",
    false
   ],
   [
    29,
    "    y=(y-y.new_tensor([.485,.456,.406])[None,:,None,None])/y.new_tensor([.229,.224,.225])[None,:,None,None]",
    "按 ImageNet 标准化",
    false
   ],
   [
    30,
    "    return suite.vgg[:7](y)",
    "取 VGG19 第二组首层激活",
    false
   ],
   [
    31,
    "   f=feat(buf[0].tanh());g=feat(x)",
    "后验重建与配对目标",
    true
   ],
   [
    32,
    "   def gram(z):",
    "逐图计算通道相关性",
    false
   ],
   [
    33,
    "    z=z.flatten(2)",
    "合并空间维度",
    false
   ],
   [
    34,
    "    return z@z.transpose(1,2)/z.shape[-1]",
    "按空间位置数归一化",
    false
   ],
   [
    35,
    "   l=F.mse_loss(f,g);r=F.mse_loss(gram(f),gram(g))",
    "特征和纹理两项误差",
    true
   ],
   [
    36,
    "   details.update(feature=l.detach(),gram=r.detach())",
    "只截断日志梯度",
    false
   ],
   [
    37,
    "   return value+.05*l+.02*r,details",
    "在负 ELBO 上加两项损失",
    true
   ],
   [
    38,
    "  m.training_loss=loss",
    "让训练器使用新损失",
    false
   ],
   [
    39,
    "  return m",
    "交回原模型",
    false
   ]
  ]
 },
 "ext94b": {
  "source": "results/paper_ext/experiment_b.py :: adain（第 27–40 行）",
  "lines": [
   [
    27,
    "def adain():",
    "逐图校色",
    false
   ],
   [
    28,
    " vae,_=load_vae(args)",
    "读取预训练 VAE",
    false
   ],
   [
    29,
    " vae.eval().to(dev)",
    "使用推理模式",
    false
   ],
   [
    30,
    " for key in ['astronaut','ginger_cat']:",
    "人像与橘猫",
    false
   ],
   [
    31,
    "  src=read_image(Path(f'inputs/gallery/{key}.png'))",
    "读取原始照片",
    false
   ],
   [
    32,
    "  x=rgb_tensor(src,dev)",
    "照片转为 RGB 张量",
    false
   ],
   [
    33,
    "  for st,l in CLASSIC.items():",
    "油画和版画各取一幅",
    false
   ],
   [
    34,
    "   r=rgb_tensor(read_image(Path('inputs/style_'+l.lower()+'.png')),dev)",
    "按画风取参考画",
    false
   ],
   [
    35,
    "   for alpha in [.25,.5,.75,1.]:",
    "四档插值系数",
    false
   ],
   [
    36,
    "    y=generated_image(latent_adain(vae,x,r,alpha))",
    "先在潜空间对齐",
    false
   ],
   [
    37,
    "    metric('color',key,st,'vae','raw',alpha,y)",
    "记录直接解码的结果",
    false
   ],
   [
    38,
    "    a=np.asarray(src,float);b=np.asarray(y,float)",
    "转浮点避免差值溢出",
    false
   ],
   [
    39,
    "    z=a+((b-a)@np.array([.299,.587,.114]))[:,:,None]",
    "保留原色度，只换亮度",
    true
   ],
   [
    40,
    "    metric('color',key,st,'vae','luma',alpha,Image.fromarray(z.round().clip(0,255).astype('uint8')))",
    "取整并裁剪到八位",
    false
   ]
  ]
 },
 "ext95": {
  "source": "results/paper_ext/experiment_b.py :: guided（第 42–75 行）",
  "lines": [
   [
    42,
    "def guided():",
    "从无引导结果开始比较",
    false
   ],
   [
    43,
    " pipe,_=load_sd(args)",
    "加载 SD 1.5",
    false
   ],
   [
    0
   ],
   [
    47,
    " for m,(n,w) in DIFFUSION.items():",
    "步数和引导系数",
    false
   ],
   [
    0
   ],
   [
    53,
    "  for key,st in [('ginger_cat','ukiyoe_woodblock'),('lakeside_pavilion','impressionist_oil')]:",
    "猫脸与亭顶",
    false
   ],
   [
    54,
    "   src=read_image(Path(f'inputs/gallery/{key}.png'))",
    "原图决定边缘位置",
    false
   ],
   [
    55,
    "   gray=cv2.cvtColor(np.asarray(src),cv2.COLOR_RGB2GRAY)",
    "按 RGB 顺序转灰度",
    false
   ],
   [
    56,
    "   edges=cv2.Canny(gray,100,200)",
    "低阈值 100，高阈值 200",
    false
   ],
   [
    57,
    "   for ctrl in ['base','full','local']:",
    "无引导、全图和局部",
    false
   ],
   [
    58,
    "    edge=edges.copy()",
    "全图保留所有边缘",
    false
   ],
   [
    59,
    "    if ctrl=='local':",
    "仅局部需要遮罩",
    false
   ],
   [
    60,
    "     x1,y1,x2,y2=roi[key]",
    "猫脸或亭顶的矩形范围",
    false
   ],
   [
    61,
    "     edge[:]=0;edge[y1:y2,x1:x2]=edges[y1:y2,x1:x2]",
    "清零后只抄回框内",
    true
   ],
   [
    0
   ],
   [
    63,
    "    hint=torch.tensor(edge,device=dev,dtype=torch.float16)[None,None].repeat(1,3,1,1)/255",
    "三通道",
    false
   ],
   [
    64,
    "    calls=[]",
    "逐步计数",
    false
   ],
   [
    65,
    "    def inject(net,args,kw):",
    "去噪前注入条件",
    false
   ],
   [
    66,
    "     z,t=args[:2]",
    "读取当前潜变量和时间",
    false
   ],
   [
    67,
    "     down,mid=cn(z,t,encoder_hidden_states=kw['encoder_hidden_states'],controlnet_cond=hint.expand(len(z),-1,-1,-1),conditioning_scale=1.,return_dict=False)",
    "按批次扩展边缘图",
    true
   ],
   [
    68,
    "     kw['down_block_additional_residuals']=down",
    "下采样块残差",
    false
   ],
   [
    69,
    "     kw['mid_block_additional_residual']=mid",
    "中间块残差",
    false
   ],
   [
    70,
    "     calls.append(1)",
    "记录一次引导",
    false
   ],
   [
    71,
    "     return args,kw",
    "传回去噪网络",
    false
   ],
   [
    72,
    "    if ctrl!='base': h=pipe.unet.register_forward_pre_hook(inject,with_kwargs=True)",
    "无引导时跳过",
    true
   ],
   [
    73,
    "    try:im,times=diffusion_result(pipe,src,STYLES[st][0],n,.55,w,dev,7,lcm)",
    "按相同种子去噪",
    false
   ],
   [
    74,
    "    finally:",
    "本次采样结束",
    false
   ],
   [
    75,
    "     if ctrl!='base':h.remove()",
    "移除钩子",
    false
   ]
  ]
 }
};
